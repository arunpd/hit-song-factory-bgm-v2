"""
Hit Song Factory — FastAPI Backend Server
Main orchestrator connecting lyrics, ACE-Step, and post-production.
Simplified: No genre presets — everything inferred from concept.
Only Male/Female/Duet voice selection + configurable song length.
"""
import uuid
import json
import logging
import asyncio
import traceback
from datetime import datetime
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, BackgroundTasks, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

from core.config import settings
from core.lyrics_generator import generate_lyrics, SongStructure
from core.voice_manager import list_voices, get_voice_profile, get_voice_gender
from core.genre_manager import list_genres
from core.acestep_client import acestep
from core.pipeline import (
    apply_mastering,
    render_youtube_mp4,
    separate_stems,
    convert_format,
)
from core.lyrical_video_generator import LyricalVideoGenerator
from core.genre_engine import build_caption, infer_language, build_bgm_caption

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── In-memory job store ──────────────────────────────────────────
jobs: dict[str, dict] = {}
jobs_file = settings.output_dir / "jobs.json"


def _save_jobs():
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

app.mount("/files", StaticFiles(directory=str(settings.output_dir)), name="files")


# ── Global Exception Handler ──────────────────────────────────────
# Catches ALL unhandled exceptions (NameError, AttributeError, etc.)
# and returns a proper JSON response instead of a blank page.

@app.exception_handler(Exception)
async def global_exception_handler(request, exc: Exception):
    logger.error(
        f"Unhandled {type(exc).__name__}: {exc}\n{traceback.format_exc()}"
    )
    # In debug mode, expose error details to the client.
    # In production, hide internals to avoid leaking config/paths.
    error_details = str(exc) if settings.debug else "Internal server error"
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "type": type(exc).__name__,
            "details": error_details,
        },
    )


# ── Request/Response Models ──────────────────────────────────────

class GenerateRequest(BaseModel):
    concept: str  # "A romantic song about meeting someone during monsoon rain in Mumbai"
    voice: str = "male"  # male, female, duet
    duration: int | None = None  # seconds (default: 240)
    mood: str | None = None
    custom_lyrics: str | None = None
    custom_lyrics_instructions: str | None = None
    audio_format: str = "mp3"
    do_mastering: bool = True
    do_stem_separation: bool = False
    render_youtube: bool = False
    youtube_title: str | None = None
    image_path: str | None = None


class GenerateBGMRequest(BaseModel):
    vibe: str  # "A tech review video about the new iPhone — sleek, modern, informative"
    energy: str = "chill"  # ambient, chill, upbeat, intense
    instruments: list | None = None  # specific instruments or null for auto-select
    duration: int = 120  # seconds (default 2 min)
    loopable: bool = True  # seamless loop structure
    do_mastering: bool = True


class GenerateBGMResult(BaseModel):
    job_id: str
    status: str
    caption: str
    vibe: str
    energy: str
    instruments: list | None = None
    duration: int
    loopable: bool


class LyricsPreviewRequest(BaseModel):
    concept: str
    mood: str | None = None
    custom_instructions: str | None = None


class LyricalVideoRequest(BaseModel):
    job_id: str
    palette: str = "neon"
    title: str = "Hit Song Factory"
    artist: str = "Hit Song Factory"
    custom_lyrics: str | None = None


class JobStatus(BaseModel):
    job_id: str
    status: str
    progress: str
    created_at: str
    completed_at: str | None = None
    error: str | None = None
    result: dict | None = None


# ── Background Job Processor ─────────────────────────────────────

async def process_song_job(job_id: str, req: GenerateRequest):
    """Full song generation pipeline — runs in background.
    No genre presets — everything inferred from the concept.
    """
    job = jobs[job_id]

    def update(status: str, progress: str):
        job["status"] = status
        job["progress"] = progress
        logger.info(f"[{job_id}] {status}: {progress}")
        _save_jobs()

    try:
        voice_gender = get_voice_gender(req.voice)
        duration = req.duration or 180  # default 3 minutes
        default_bpm = 100  # inferred from concept in build_caption
        default_key = "C"
        default_time_signature = "4/4"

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
                    mood=req.mood or "emotional",
                    custom_instructions=req.custom_lyrics_instructions or "",
                )
                lyrics_text = song_structure.to_lyrics_text()

                if song_structure:
                    (job_dir / "lyrics.json").write_text(
                        json.dumps(song_structure.to_dict(), indent=2, ensure_ascii=False)
                    )

            except Exception as e:
                logger.error(f"Lyrics generation failed: {e}")
                update("failed", f"Lyrics generation failed: {str(e)}")
                return

        (job_dir / "lyrics.txt").write_text(lyrics_text)

        # Step 2: Build caption for ACE-Step (includes voice)
        update("generating_music", "Building song prompt...")
        caption = build_caption(
            concept=req.concept,
            voice_gender=voice_gender,
            duration=duration,
        )

        # Step 3: Generate music via ACE-Step
        update("generating_music", f"Generating song ({duration}s)...")
        try:
            result = await acestep.generate_and_wait(
                caption=caption,
                lyrics=lyrics_text,
                bpm=default_bpm,
                key_scale=default_key,
                time_signature=default_time_signature,
                duration=duration,
                vocal_language="hi",  # Will be inferred from lyrics
                audio_format="wav",
            )
        except Exception as e:
            logger.error(f"ACE-Step generation failed: {e}")
            update("failed", f"Music generation failed: {str(e)}")
            return

        # Get the generated audio file from ACE-Step result
        result_str = result.get("result", "[]")
        try:
            if isinstance(result_str, str):
                result_data = json.loads(result_str)
            else:
                result_data = result_str
        except json.JSONDecodeError:
            result_data = []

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

        # Step 4: Stem separation (optional)
        if req.do_stem_separation:
            update("stems", "Separating vocals and instruments...")
            try:
                stems_dir = job_dir / "stems"
                stems = await separate_stems(raw_dest, stems_dir)
                job["stems"] = {k: str(v) for k, v in stems.items()}
            except Exception as e:
                logger.warning(f"Stem separation failed: {e}")

        # Step 5: Mastering
        final_audio = raw_dest
        if req.do_mastering:
            update("mastering", "Applying professional mastering...")
            mastered_path = job_dir / "mastered.wav"
            try:
                final_audio = await apply_mastering(raw_dest, mastered_path)
            except Exception as e:
                logger.warning(f"Mastering failed, using raw output: {e}")
                final_audio = raw_dest

        # Step 6: Convert to final format
        if req.audio_format != "wav":
            update("converting", f"Converting to {req.audio_format}...")
            format_path = job_dir / f"final.{req.audio_format}"
            final_audio = await convert_format(final_audio, format_path, req.audio_format)

        # Step 7: YouTube MP4 (optional)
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
            "lyrics_file": str(job_dir / "lyrics.txt"),
            "voice": req.voice,
            "bpm": default_bpm,
            "key": default_key,
            "duration": duration,
            "format": req.audio_format,
            "job_dir": str(job_dir),
        }
        _save_jobs()

    except (NameError, AttributeError, KeyError, TypeError) as e:
        # Developer bugs — log full traceback for debugging
        logger.error(
            f"Job {job_id} FAILED: {type(e).__name__}: {e}\n"
            f"{traceback.format_exc()}"
        )
        update("failed", f"{type(e).__name__}: {e}")

    except Exception as e:
        # Catch-all for unexpected errors
        logger.exception(f"Job {job_id} crashed unexpectedly")
        update("failed", "Unexpected error — check server logs")


# ── Lyrical Video Job Processor ────────────────────────────────

async def process_lyrical_video_job(job_id: str, req: LyricalVideoRequest):
    """Generate lyrical video from an existing song."""
    job = jobs[job_id]

    def update(status: str, progress: str):
        job["status"] = status
        job["progress"] = progress
        logger.info(f"[{job_id}] {status}: {progress}")
        _save_jobs()

    try:
        source_job_id = req.job_id
        if source_job_id not in jobs:
            update("failed", f"Source song job {source_job_id} not found")
            return

        source_job = jobs[source_job_id]
        if not source_job.get("result"):
            update("failed", "Source song has no result")
            return

        result = source_job["result"]
        audio_file = result.get("audio_file", "")
        audio_path = Path(audio_file)

        if not audio_path.exists():
            update("failed", f"Audio file not found: {audio_file}")
            return

        # Get lyrics
        lyrics_file = result.get("lyrics_file") or ""
        lyrics_path = Path(lyrics_file) if lyrics_file else None
        if req.custom_lyrics:
            lyrics_text = req.custom_lyrics
        elif lyrics_path and lyrics_path.exists():
            lyrics_text = lyrics_path.read_text()
        else:
            source_req = source_job.get("request", {})
            if source_req.get("custom_lyrics"):
                lyrics_text = source_req["custom_lyrics"]
            else:
                update("failed", "No lyrics found for this song")
                return

        title = req.title or result.get("title", "Hit Song")
        artist = req.artist

        update("generating_video", f"Generating lyrical video ({title})...")

        generator = LyricalVideoGenerator(settings.output_dir)
        videos = await generator.generate(
            song_id=job_id,
            audio_path=audio_path,
            lyrics_text=lyrics_text,
            title=title,
            artist=artist,
            palette_name=req.palette,
        )

        update("completed", "Lyrical video generation complete!")
        job["completed_at"] = datetime.now().isoformat()
        job["result"] = {
            "title": f"Lyrical Video: {title}",
            "videos": videos,
            "source_job": source_job_id,
            "palette": req.palette,
        }
        _save_jobs()

    except (NameError, AttributeError, KeyError, TypeError) as e:
        # Developer bugs — log full traceback for debugging
        logger.error(
            f"Job {job_id} FAILED: {type(e).__name__}: {e}\n"
            f"{traceback.format_exc()}"
        )
        update("failed", f"{type(e).__name__}: {e}")

    except Exception as e:
        # Catch-all for unexpected errors
        logger.exception(f"Video job {job_id} crashed unexpectedly")
        update("failed", "Unexpected error — check server logs")


# ── BGM Job Processor ─────────────────────────────────────────────

async def process_bgm_job(job_id: str, req: GenerateBGMRequest):
    """Generate instrumental background music for YouTube video.

    Key differences from regular song generation:
    - NO vocals (instrumental only)
    - Loop-friendly structure (no dramatic endings)
    - Sits under voiceover (not competing for attention)
    - Consistent energy throughout
    """
    job = jobs[job_id]

    def update(status: str, progress: str):
        job["status"] = status
        job["progress"] = progress
        logger.info(f"[{job_id}] {status}: {progress}")
        _save_jobs()

    try:
        duration = req.duration or 120
        default_bpm = 90  # will be overridden by energy level in caption

        job_dir = settings.output_dir / job_id
        job_dir.mkdir(parents=True, exist_ok=True)

        # Step 1: Build BGM caption (no vocals, loop-friendly)
        update("building_prompt", "Building BGM prompt...")
        caption = build_bgm_caption(
            vibe=req.vibe,
            energy=req.energy,
            instruments=req.instruments,
            duration=duration,
            loopable=req.loopable,
        )

        job["caption"] = caption

        # Step 2: Generate instrumental music via ACE-Step
        update("generating_music", f"Generating BGM ({duration}s)...")
        try:
            result = await acestep.generate_and_wait(
                caption=caption,
                lyrics="",  # NO LYRICS — instrumental only
                bpm=default_bpm,
                key_scale="C",
                time_signature="4/4",
                duration=duration,
                vocal_language="",  # NO VOCALS
                audio_format="wav",
            )
        except Exception as e:
            logger.error(f"ACE-Step BGM generation failed: {e}")
            update("failed", f"Music generation failed: {str(e)}")
            return

        # Get the generated audio file from ACE-Step result
        result_str = result.get("result", "[]")
        try:
            if isinstance(result_str, str):
                result_data = json.loads(result_str)
            else:
                result_data = result_str
        except json.JSONDecodeError:
            result_data = []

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
            logger.info(f"Downloaded BGM audio to {raw_dest}")
        except Exception as e:
            logger.error(f"BGM audio download failed: {e}")
            update("failed", f"Audio download failed: {str(e)}")
            return

        # Step 3: Mastering (optional)
        final_audio = raw_dest
        if req.do_mastering:
            update("mastering", "Applying BGM mastering...")
            mastered_path = job_dir / "mastered.wav"
            try:
                final_audio = await apply_mastering(raw_dest, mastered_path)
            except Exception as e:
                logger.warning(f"BGM mastering failed, using raw output: {e}")
                final_audio = raw_dest

        # Step 4: Convert to MP3 (default for BGM)
        update("converting", "Converting to MP3...")
        mp3_path = job_dir / "final.mp3"
        try:
            final_audio = await convert_format(final_audio, mp3_path, "mp3")
        except Exception as e:
            logger.warning(f"BGM conversion failed, using WAV: {e}")
            final_audio = raw_dest

        # Done!
        update("completed", "BGM generation complete!")
        job["completed_at"] = datetime.now().isoformat()
        job["result"] = {
            "title": f"BGM: {req.vibe[:50]}",
            "audio_file": str(final_audio),
            "caption": caption,
            "vibe": req.vibe,
            "energy": req.energy,
            "instruments": req.instruments,
            "bpm": default_bpm,
            "duration": duration,
            "loopable": req.loopable,
            "format": "mp3",
            "job_dir": str(job_dir),
        }
        _save_jobs()

    except (NameError, AttributeError, KeyError, TypeError) as e:
        logger.error(
            f"Job {job_id} FAILED: {type(e).__name__}: {e}\n"
            f"{traceback.format_exc()}"
        )
        update("failed", f"{type(e).__name__}: {e}")

    except Exception as e:
        logger.exception(f"Job {job_id} crashed unexpectedly")
        update("failed", "Unexpected error — check server logs")


# ── API Endpoints ────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    acestep_ok = await acestep.health_check()
    return {
        "status": "ok",
        "acestep_connected": acestep_ok,
        "acestep_url": settings.acestep_api_url,
    }


@app.get("/api/voices")
async def get_voices():
    """List available voices — Male, Female, Duet."""
    return {"voices": list_voices()}


@app.get("/api/genres")
async def get_genres():
    """List all available genre presets."""
    return {"genres": list_genres()}


@app.post("/api/lyrics/preview")
async def preview_lyrics(req: LyricsPreviewRequest):
    """Generate lyrics without creating a song. Preview and edit before committing."""
    try:
        song = await generate_lyrics(
            concept=req.concept,
            mood=req.mood or "emotional",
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


@app.delete("/api/jobs/bulk")
async def delete_failed_jobs():
    """Delete all failed jobs and their disk files."""
    failed_ids = [jid for jid, j in jobs.items() if j.get("status") == "failed"]
    deleted = 0
    for job_id in failed_ids:
        job_dir = settings.output_dir / job_id
        if job_dir.exists():
            import shutil
            shutil.rmtree(job_dir)
        del jobs[job_id]
        deleted += 1
    _save_jobs()
    return {"deleted_count": deleted, "job_ids": failed_ids}


@app.post("/api/generate-lyrical-video")
async def generate_lyrical_video(req: LyricalVideoRequest, background_tasks: BackgroundTasks):
    """Generate a lyrical video from an existing song."""
    job_id = str(uuid.uuid4())[:8]

    jobs[job_id] = {
        "job_id": job_id,
        "status": "queued",
        "progress": "Queued for lyrical video...",
        "created_at": datetime.now().isoformat(),
        "completed_at": None,
        "error": None,
        "result": None,
        "request": req.model_dump(),
    }
    _save_jobs()

    background_tasks.add_task(process_lyrical_video_job, job_id, req)
    return {"job_id": job_id, "status": "queued"}


@app.post("/api/generate-bgm")
async def generate_bgm(req: GenerateBGMRequest, background_tasks: BackgroundTasks):
    """Generate instrumental background music for YouTube video."""
    job_id = str(uuid.uuid4())[:8]

    jobs[job_id] = {
        "job_id": job_id,
        "status": "queued",
        "progress": "Queued for BGM generation...",
        "created_at": datetime.now().isoformat(),
        "completed_at": None,
        "error": None,
        "result": None,
        "request": req.model_dump(),
    }
    _save_jobs()

    background_tasks.add_task(process_bgm_job, job_id, req)
    return {"job_id": job_id, "status": "queued"}


@app.get("/api/bgm-jobs/{job_id}")
async def get_bgm_job(job_id: str):
    """Poll BGM job status."""
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="BGM job not found")
    return {
        "status": job["status"],
        "progress": job.get("progress", ""),
        "result": job.get("result"),
        "error": job.get("error"),
    }


@app.get("/api/bgm-jobs/{job_id}/audio")
async def get_bgm_audio(job_id: str):
    """Download BGM audio file."""
    job = jobs.get(job_id)
    if not job or not job.get("result"):
        raise HTTPException(status_code=404, detail="Job not found")
    audio_file = job["result"].get("audio_file", "")
    if not audio_file:
        raise HTTPException(status_code=404, detail="No audio file")
    file_path = Path(audio_file)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")
    return FileResponse(file_path, media_type="audio/mpeg", filename="bgm.mp3")


@app.get("/api/download/{job_id}/{filename}")
async def download_file(job_id: str, filename: str):
    """Download a generated file."""
    file_path = settings.output_dir / job_id / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path, filename=filename)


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
