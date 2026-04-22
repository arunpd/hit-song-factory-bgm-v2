"""
Hit Song Factory — FastAPI Backend Server
Main orchestrator connecting lyrics, ACE-Step, and post-production.
"""
import uuid
import json
import logging
import asyncio
from datetime import datetime
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, BackgroundTasks, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

from core.config import settings
from core.genre_engine import get_genre, list_genres, build_caption
from core.lyrics_generator import generate_lyrics, SongStructure
from core.voice_manager import list_voices, get_voice, register_custom_voice, VoiceProfile
from core.acestep_client import acestep
from core.pipeline import (
    apply_mastering,
    render_youtube_mp4,
    separate_stems,
    convert_format,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── In-memory job store ──────────────────────────────────────────
jobs: dict[str, dict] = {}
jobs_file = settings.output_dir / "jobs.json"


def _save_jobs():
    # Only save metadata, not transient state
    serializable = {}
    for k, v in jobs.items():
        entry = {kk: vv for kk, vv in v.items() if kk != "future"}
        serializable[k] = entry
    jobs_file.write_text(json.dumps(serializable, indent=2, default=str))


def _load_jobs():
    global jobs
    if jobs_file.exists():
        try:
            data = json.loads(jobs_file.read_text())
            for k, v in data.items():
                jobs[k] = v
        except Exception:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    _load_jobs()
    # Check ACE-Step connectivity
    healthy = await acestep.health_check()
    logger.info(f"ACE-Step API: {'connected' if healthy else 'NOT REACHABLE'} at {settings.acestep_api_url}")
    yield


app = FastAPI(
    title="Hit Song Factory",
    description="AI-powered commercial song generation pipeline",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve output files
app.mount("/files", StaticFiles(directory=str(settings.output_dir)), name="files")


# ── Request/Response Models ──────────────────────────────────────

class GenerateRequest(BaseModel):
    concept: str  # "A romantic Bollywood song about monsoon love"
    genre: str = "bollywood_romantic"
    voice: str = "bollywood_male"
    mood: str | None = None
    bpm: int | None = None
    key: str | None = None
    duration: int | None = None
    language: str | None = None
    custom_lyrics: str | None = None  # Override auto-generated lyrics
    custom_lyrics_instructions: str | None = None
    audio_format: str = "mp3"
    do_mastering: bool = True
    do_stem_separation: bool = False
    render_youtube: bool = False
    youtube_title: str | None = None
    image_path: str | None = None


class LyricsPreviewRequest(BaseModel):
    concept: str
    genre: str = "bollywood_romantic"
    mood: str | None = None
    language: str | None = None
    custom_instructions: str | None = None


class CustomVoiceRequest(BaseModel):
    name: str
    display_name: str
    description: str
    gender: str
    language: str
    style: str
    lora_path: str | None = None
    reference_audio: str | None = None


class JobStatus(BaseModel):
    job_id: str
    status: str  # queued, generating_lyrics, generating_music, mastering, stems, youtube, completed, failed
    progress: str
    created_at: str
    completed_at: str | None = None
    error: str | None = None
    result: dict | None = None


# ── Background Job Processor ─────────────────────────────────────

async def process_song_job(job_id: str, req: GenerateRequest):
    """Full song generation pipeline — runs in background."""
    job = jobs[job_id]

    def update(status: str, progress: str):
        job["status"] = status
        job["progress"] = progress
        logger.info(f"[{job_id}] {status}: {progress}")
        _save_jobs()

    try:
        genre_preset = get_genre(req.genre)
        voice = get_voice(req.voice)
        lang = req.language or voice.language
        mood = req.mood or genre_preset.mood_keywords[0]
        bpm = req.bpm or genre_preset.default_bpm
        key = req.key or genre_preset.default_key
        duration = req.duration or genre_preset.default_duration

        job_dir = settings.output_dir / job_id
        job_dir.mkdir(parents=True, exist_ok=True)

        # Step 1: Generate or use custom lyrics
        if req.custom_lyrics:
            update("lyrics", "Using provided lyrics")
            lyrics_text = req.custom_lyrics
            song_structure = None
        else:
            update("generating_lyrics", "Writing song lyrics with AI...")
            try:
                song_structure = await generate_lyrics(
                    concept=req.concept,
                    genre_description=genre_preset.description,
                    language=lang,
                    mood=mood,
                    bpm=bpm,
                    custom_instructions=req.custom_lyrics_instructions or "",
                )
                lyrics_text = song_structure.to_lyrics_text()

                # Save lyrics
                (job_dir / "lyrics.txt").write_text(lyrics_text)
                if song_structure:
                    (job_dir / "lyrics.json").write_text(
                        json.dumps(song_structure.to_dict(), indent=2, ensure_ascii=False)
                    )

            except Exception as e:
                logger.error(f"Lyrics generation failed: {e}")
                update("failed", f"Lyrics generation failed: {str(e)}")
                return

        # Step 2: Build caption for ACE-Step (includes voice)
        update("generating_music", "Building song prompt...")
        caption = build_caption(
            genre=genre_preset,
            mood=mood,
            bpm=bpm,
            key=key,
            voice_gender=voice.gender,
            voice_style=voice.style,
            voice_description=voice.description,
        )

        # Step 3: Handle LoRA if voice has one
        lora_name = None
        if voice.lora_path:
            update("generating_music", f"Loading voice model: {voice.display_name}")
            try:
                await acestep.load_lora(voice.name, voice.lora_path)
                lora_name = voice.name
            except Exception as e:
                logger.warning(f"Failed to load LoRA: {e}, continuing without it")

        # Step 4: Generate music via ACE-Step
        update("generating_music", f"Generating {genre_preset.display_name} song ({duration}s)...")
        try:
            result = await acestep.generate_and_wait(
                caption=caption,
                lyrics=lyrics_text,
                bpm=bpm,
                key_scale=key,
                time_signature=genre_preset.default_time_signature,
                duration=duration,
                vocal_language=lang,
                audio_format="wav",  # Always generate WAV first for post-production
                lora_name=lora_name,
                lora_scale=voice.lora_scale if voice.lora_path else 0.8,
            )
        except Exception as e:
            logger.error(f"ACE-Step generation failed: {e}")
            update("failed", f"Music generation failed: {str(e)}")
            return

        # Get the generated audio file from ACE-Step result
        # The result field is a JSON string containing file path
        result_str = result.get("result", "[]")
        try:
            if isinstance(result_str, str):
                result_data = json.loads(result_str)
            else:
                result_data = result_str
        except json.JSONDecodeError:
            result_data = []

        # Find the file path
        audio_path = None
        if isinstance(result_data, list) and result_data:
            audio_path = result_data[0].get("file")
        elif isinstance(result_data, dict):
            audio_path = result_data.get("file")

        if not audio_path:
            update("failed", f"No audio file in ACE-Step result: {result_str[:200]}")
            return

        # Download audio from ACE-Step
        raw_dest = job_dir / "raw_output.wav"
        try:
            await acestep.download_audio(audio_path, raw_dest)
            logger.info(f"Downloaded audio to {raw_dest}")
        except Exception as e:
            logger.error(f"Audio download failed: {e}")
            update("failed", f"Audio download failed: {str(e)}")
            return

        # Step 5: Stem separation (optional)
        if req.do_stem_separation:
            update("stems", "Separating vocals and instruments...")
            try:
                stems_dir = job_dir / "stems"
                stems = await separate_stems(raw_dest, stems_dir)
                job["stems"] = {k: str(v) for k, v in stems.items()}
            except Exception as e:
                logger.warning(f"Stem separation failed: {e}")

        # Step 6: Mastering
        final_audio = raw_dest
        if req.do_mastering:
            update("mastering", "Applying professional mastering...")
            mastered_path = job_dir / "mastered.wav"
            try:
                final_audio = await apply_mastering(raw_dest, mastered_path)
            except Exception as e:
                logger.warning(f"Mastering failed, using raw output: {e}")
                final_audio = raw_dest

        # Step 7: Convert to final format
        if req.audio_format != "wav":
            update("converting", f"Converting to {req.audio_format}...")
            format_path = job_dir / f"final.{req.audio_format}"
            final_audio = await convert_format(final_audio, format_path, req.audio_format)

        # Step 8: YouTube MP4 (optional)
        youtube_path = None
        if req.render_youtube:
            update("youtube", "Rendering YouTube MP4...")
            yt_title = req.youtube_title or (song_structure.title if song_structure else "Hit Song")
            youtube_path = job_dir / "youtube.mp4"
            try:
                img = Path(req.image_path) if req.image_path else None
                await render_youtube_mp4(final_audio, youtube_path, yt_title, img)
            except Exception as e:
                logger.warning(f"YouTube render failed: {e}")
                youtube_path = None

        # Done!
        update("completed", "Song generation complete!")
        job["completed_at"] = datetime.now().isoformat()
        job["result"] = {
            "title": song_structure.title if song_structure else "Custom Song",
            "audio_file": str(final_audio),
            "youtube_file": str(youtube_path) if youtube_path else None,
            "lyrics_file": str(job_dir / "lyrics.txt") if not req.custom_lyrics else None,
            "genre": req.genre,
            "voice": req.voice,
            "bpm": bpm,
            "key": key,
            "duration": duration,
            "language": lang,
            "format": req.audio_format,
            "job_dir": str(job_dir),
        }
        _save_jobs()

    except Exception as e:
        logger.exception(f"Job {job_id} failed")
        update("failed", str(e))


# ── Remix & Voice Clone Job Processors ─────────────────────────

async def process_remix_job(
    job_id: str, upload_path: Path, concept: str, genre: str,
    mood: str, bpm: int, key: str, duration: int,
    vocal_language: str, audio_format: str, cover_strength: float,
    do_mastering: bool,
):
    """Remix pipeline — upload source audio, ACE-Step transforms it."""
    job = jobs[job_id]

    def update(status: str, progress: str):
        job["status"] = status
        job["progress"] = progress
        logger.info(f"[{job_id}] {status}: {progress}")
        _save_jobs()

    try:
        genre_preset = get_genre(genre)
        mood = mood or genre_preset.mood_keywords[0]
        bpm = bpm or genre_preset.default_bpm
        key = key or genre_preset.default_key
        duration = duration or genre_preset.default_duration

        job_dir = settings.output_dir / job_id
        job_dir.mkdir(parents=True, exist_ok=True)

        # Build caption for the target style
        caption = build_caption(genre=genre_preset, mood=mood, bpm=bpm, key=key)
        if concept:
            caption = f"{concept}. {caption}"

        lyrics = "[Instrumental]"

        update("generating_music", f"Remixing into {genre_preset.display_name} style ({cover_strength:.0%} strength)...")

        result = await acestep.upload_and_wait(
            audio_file=upload_path,
            caption=caption,
            lyrics=lyrics,
            file_field="src_audio",
            task_type="cover",
            bpm=bpm,
            key_scale=key,
            time_signature=genre_preset.default_time_signature,
            duration=duration,
            vocal_language=vocal_language,
            audio_format="wav",
            cover_strength=cover_strength,
        )

        # Download the result
        result_str = result.get("result", "[]")
        try:
            result_data = json.loads(result_str) if isinstance(result_str, str) else result_str
        except json.JSONDecodeError:
            result_data = []

        audio_path = None
        if isinstance(result_data, list) and result_data:
            audio_path = result_data[0].get("file")
        elif isinstance(result_data, dict):
            audio_path = result_data.get("file")

        if not audio_path:
            update("failed", f"No audio in result: {str(result_str)[:200]}")
            return

        raw_dest = job_dir / "raw_output.wav"
        await acestep.download_audio(audio_path, raw_dest)

        # Mastering
        final_audio = raw_dest
        if do_mastering:
            update("mastering", "Applying professional mastering...")
            try:
                final_audio = await apply_mastering(raw_dest, job_dir / "mastered.wav")
            except Exception:
                final_audio = raw_dest

        # Convert format
        if audio_format != "wav":
            update("converting", f"Converting to {audio_format}...")
            format_path = job_dir / f"final.{audio_format}"
            final_audio = await convert_format(final_audio, format_path, audio_format)

        update("completed", "Remix complete!")
        job["completed_at"] = datetime.now().isoformat()
        job["result"] = {
            "title": f"Remix: {concept or genre_preset.display_name}",
            "audio_file": str(final_audio),
            "youtube_file": None,
            "lyrics_file": None,
            "genre": genre,
            "voice": "remix",
            "bpm": bpm,
            "key": key,
            "duration": duration,
            "language": vocal_language,
            "format": audio_format,
            "job_dir": str(job_dir),
        }
        _save_jobs()

    except Exception as e:
        logger.exception(f"Remix job {job_id} failed")
        update("failed", str(e))


async def process_clone_job(
    job_id: str, upload_path: Path, concept: str, genre: str,
    mood: str, bpm: int, key: str, duration: int,
    vocal_language: str, audio_format: str, do_mastering: bool,
):
    """Voice Clone pipeline — upload voice reference, generate new song in that voice."""
    job = jobs[job_id]

    def update(status: str, progress: str):
        job["status"] = status
        job["progress"] = progress
        logger.info(f"[{job_id}] {status}: {progress}")
        _save_jobs()

    try:
        genre_preset = get_genre(genre)
        mood = mood or genre_preset.mood_keywords[0]
        bpm = bpm or genre_preset.default_bpm
        key = key or genre_preset.default_key
        duration = duration or genre_preset.default_duration

        job_dir = settings.output_dir / job_id
        job_dir.mkdir(parents=True, exist_ok=True)

        # Generate lyrics for the concept
        if concept:
            update("generating_lyrics", "Writing lyrics with AI...")
            try:
                song = await generate_lyrics(
                    concept=concept,
                    genre_description=genre_preset.description,
                    language=vocal_language,
                    mood=mood,
                    bpm=bpm,
                )
                lyrics_text = song.to_lyrics_text()
                (job_dir / "lyrics.txt").write_text(lyrics_text)
                title = song.title
            except Exception:
                lyrics_text = f"[Verse]\n{concept}\n\n[Chorus]\n{concept}"
                title = concept[:50]
        else:
            lyrics_text = "[Instrumental]"
            title = "Voice Clone"

        caption = build_caption(genre=genre_preset, mood=mood, bpm=bpm, key=key)
        if concept:
            caption = f"{concept}. {caption}"

        update("generating_music", f"Generating song in cloned voice ({duration}s)...")

        result = await acestep.upload_and_wait(
            audio_file=upload_path,
            caption=caption,
            lyrics=lyrics_text,
            file_field="reference_audio",
            task_type="text2music",
            bpm=bpm,
            key_scale=key,
            time_signature=genre_preset.default_time_signature,
            duration=duration,
            vocal_language=vocal_language,
            audio_format="wav",
        )

        # Download the result
        result_str = result.get("result", "[]")
        try:
            result_data = json.loads(result_str) if isinstance(result_str, str) else result_str
        except json.JSONDecodeError:
            result_data = []

        audio_path = None
        if isinstance(result_data, list) and result_data:
            audio_path = result_data[0].get("file")
        elif isinstance(result_data, dict):
            audio_path = result_data.get("file")

        if not audio_path:
            update("failed", f"No audio in result: {str(result_str)[:200]}")
            return

        raw_dest = job_dir / "raw_output.wav"
        await acestep.download_audio(audio_path, raw_dest)

        # Mastering
        final_audio = raw_dest
        if do_mastering:
            update("mastering", "Applying professional mastering...")
            try:
                final_audio = await apply_mastering(raw_dest, job_dir / "mastered.wav")
            except Exception:
                final_audio = raw_dest

        # Convert format
        if audio_format != "wav":
            update("converting", f"Converting to {audio_format}...")
            format_path = job_dir / f"final.{audio_format}"
            final_audio = await convert_format(final_audio, format_path, audio_format)

        update("completed", "Voice clone song complete!")
        job["completed_at"] = datetime.now().isoformat()
        job["result"] = {
            "title": title,
            "audio_file": str(final_audio),
            "youtube_file": None,
            "lyrics_file": str(job_dir / "lyrics.txt") if concept else None,
            "genre": genre,
            "voice": "voice-clone",
            "bpm": bpm,
            "key": key,
            "duration": duration,
            "language": vocal_language,
            "format": audio_format,
            "job_dir": str(job_dir),
        }
        _save_jobs()

    except Exception as e:
        logger.exception(f"Voice clone job {job_id} failed")
        update("failed", str(e))


# ── API Endpoints ────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    acestep_ok = await acestep.health_check()
    return {
        "status": "ok",
        "acestep_connected": acestep_ok,
        "acestep_url": settings.acestep_api_url,
    }


@app.get("/api/genres")
async def get_genres():
    return {"genres": list_genres()}


@app.get("/api/voices")
async def get_voices(style: str = None, gender: str = None, language: str = None):
    return {"voices": list_voices(style=style, gender=gender, language=language)}


@app.post("/api/lyrics/preview")
async def preview_lyrics(req: LyricsPreviewRequest):
    """Generate lyrics without creating a song. Preview and edit before committing."""
    try:
        genre_preset = get_genre(req.genre)
        lang = req.language or genre_preset.vocal_language
        mood = req.mood or genre_preset.mood_keywords[0]

        song = await generate_lyrics(
            concept=req.concept,
            genre_description=genre_preset.description,
            language=lang,
            mood=mood,
            bpm=genre_preset.default_bpm,
            custom_instructions=req.custom_instructions or "",
        )

        return {
            "success": True,
            "song": song.to_dict(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/generate")
async def generate_song(req: GenerateRequest, background_tasks: BackgroundTasks):
    """Start full song generation pipeline."""
    job_id = str(uuid.uuid4())[:8]

    jobs[job_id] = {
        "job_id": job_id,
        "status": "queued",
        "progress": "Waiting to start...",
        "created_at": datetime.now().isoformat(),
        "completed_at": None,
        "error": None,
        "result": None,
        "request": req.model_dump(),
    }
    _save_jobs()

    background_tasks.add_task(process_song_job, job_id, req)

    return {"job_id": job_id, "status": "queued"}


@app.get("/api/jobs/{job_id}")
async def get_job(job_id: str):
    """Get job status and results."""
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return jobs[job_id]


@app.get("/api/jobs")
async def list_jobs():
    """List all jobs."""
    return {"jobs": list(jobs.values())}


@app.delete("/api/jobs/{job_id}")
async def delete_job(job_id: str):
    """Delete a job and its files."""
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    job_dir = settings.output_dir / job_id
    if job_dir.exists():
        import shutil
        shutil.rmtree(job_dir)

    del jobs[job_id]
    _save_jobs()
    return {"deleted": True}


@app.post("/api/remix")
async def remix_song(
    background_tasks: BackgroundTasks,
    audio: UploadFile = File(...),
    concept: str = Form(""),
    genre: str = Form("pop_english"),
    mood: str = Form(""),
    bpm: int = Form(120),
    key: str = Form("C major"),
    duration: int = Form(180),
    vocal_language: str = Form("en"),
    audio_format: str = Form("mp3"),
    cover_strength: float = Form(0.7),
    do_mastering: bool = Form(True),
):
    """Remix a song — upload audio, ACE-Step transforms it into a new style."""
    job_id = str(uuid.uuid4())[:8]
    job_dir = settings.output_dir / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    # Save uploaded audio
    upload_path = job_dir / f"source{Path(audio.filename).suffix}"
    content = await audio.read()
    upload_path.write_bytes(content)

    jobs[job_id] = {
        "job_id": job_id, "status": "queued", "progress": "Queued for remix...",
        "created_at": datetime.now().isoformat(), "completed_at": None,
        "error": None, "result": None,
        "request": {"concept": concept, "genre": genre, "type": "remix"},
    }
    _save_jobs()

    background_tasks.add_task(process_remix_job, job_id, upload_path, concept, genre, mood, bpm, key, duration, vocal_language, audio_format, cover_strength, do_mastering)
    return {"job_id": job_id, "status": "queued"}


@app.post("/api/voice-clone")
async def voice_clone_song(
    background_tasks: BackgroundTasks,
    audio: UploadFile = File(...),
    concept: str = Form(""),
    genre: str = Form("pop_english"),
    mood: str = Form(""),
    bpm: int = Form(120),
    key: str = Form("C major"),
    duration: int = Form(180),
    vocal_language: str = Form("en"),
    audio_format: str = Form("mp3"),
    do_mastering: bool = Form(True),
):
    """Voice Clone — upload a voice sample, generate a new song sung in that voice."""
    job_id = str(uuid.uuid4())[:8]
    job_dir = settings.output_dir / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    upload_path = job_dir / f"reference{Path(audio.filename).suffix}"
    content = await audio.read()
    upload_path.write_bytes(content)

    jobs[job_id] = {
        "job_id": job_id, "status": "queued", "progress": "Queued for voice clone...",
        "created_at": datetime.now().isoformat(), "completed_at": None,
        "error": None, "result": None,
        "request": {"concept": concept, "genre": genre, "type": "voice-clone"},
    }
    _save_jobs()

    background_tasks.add_task(process_clone_job, job_id, upload_path, concept, genre, mood, bpm, key, duration, vocal_language, audio_format, do_mastering)
    return {"job_id": job_id, "status": "queued"}


@app.get("/api/download/{job_id}/{filename}")
async def download_file(job_id: str, filename: str):
    """Download a generated file."""
    file_path = settings.output_dir / job_id / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path, filename=filename)


@app.post("/api/voices/register")
async def register_voice(req: CustomVoiceRequest):
    """Register a custom voice profile."""
    voice = register_custom_voice(
        name=req.name,
        display_name=req.display_name,
        description=req.description,
        gender=req.gender,
        language=req.language,
        style=req.style,
        lora_path=req.lora_path,
        reference_audio=req.reference_audio,
    )
    return {"voice": voice.__dict__}


@app.get("/api/models")
async def list_models():
    """List ACE-Step models."""
    try:
        return await acestep.list_models()
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"ACE-Step not reachable: {e}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=settings.host, port=settings.port)
