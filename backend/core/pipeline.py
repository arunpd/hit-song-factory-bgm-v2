"""
Hit Song Factory — Post-Production Pipeline
Handles stem separation, mastering, normalization, and final rendering.
"""
import asyncio
import logging
import subprocess
import json
from pathlib import Path
from core.config import settings

logger = logging.getLogger(__name__)


async def separate_stems(
    input_path: Path,
    output_dir: Path,
    model: str = "htdemucs",
) -> dict[str, Path]:
    """
    Separate audio into stems using Demucs.
    Returns dict of stem_name -> file_path.
    """
    output_dir.mkdir(parents=True, exist_ok=True)

    cmd = [
        "python", "-m", "demucs",
        "-n", model,
        "--two-stems", "vocals",  # vocals + accompaniment
        "-o", str(output_dir),
        str(input_path),
    ]

    logger.info(f"Running Demucs stem separation: {' '.join(cmd)}")

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, stderr = await proc.communicate()

    if proc.returncode != 0:
        logger.error(f"Demucs failed: {stderr.decode()[:500]}")
        raise RuntimeError(f"Demucs stem separation failed: {stderr.decode()[:200]}")

    # Find output files
    stems = {}
    for f in output_dir.rglob("*.wav"):
        name = f.stem.lower()
        if "vocals" in name:
            stems["vocals"] = f
        elif "no_vocals" in name or "accompaniment" in name or "other" in name:
            stems["accompaniment"] = f

    logger.info(f"Stems separated: {list(stems.keys())}")
    return stems


async def measure_loudness(file_path: Path) -> dict:
    """Measure integrated loudness using ffmpeg loudnorm filter."""
    cmd = [
        "ffmpeg", "-i", str(file_path),
        "-af", "loudnorm=print_format=json",
        "-f", "null", "-",
    ]

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await proc.communicate()
    output = stderr.decode()

    # Parse the JSON from loudnorm output
    try:
        json_start = output.rfind("{")
        json_end = output.rfind("}") + 1
        if json_start >= 0:
            loudness_data = json.loads(output[json_start:json_end])
            return loudness_data
    except json.JSONDecodeError:
        pass

    return {}


async def normalize_loudness(
    input_path: Path,
    output_path: Path,
    target_lufs: float | None = None,
) -> Path:
    """
    Normalize audio to target LUFS using ffmpeg two-pass loudnorm.
    """
    target = target_lufs or settings.target_lufs

    # First pass: measure
    loudness = await measure_loudness(input_path)

    if loudness:
        # Two-pass normalization for better results
        cmd = [
            "ffmpeg", "-y",
            "-i", str(input_path),
            "-af", (
                f"loudnorm=I={target}:TP=-1.5:LRA=11:"
                f"measured_I={loudness.get('input_i', -24)}:"
                f"measured_TP={loudness.get('input_tp', -1)}:"
                f"measured_LRA={loudness.get('input_lra', 11)}:"
                f"measured_thresh={loudness.get('input_thresh', -34)}:"
                f"linear=true"
            ),
            "-ar", str(settings.output_sample_rate),
            str(output_path),
        ]
    else:
        # Single-pass fallback
        cmd = [
            "ffmpeg", "-y",
            "-i", str(input_path),
            "-af", f"loudnorm=I={target}:TP=-1.5:LRA=11",
            "-ar", str(settings.output_sample_rate),
            str(output_path),
        ]

    logger.info(f"Normalizing {input_path.name} to {target} LUFS")

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await proc.communicate()

    if proc.returncode != 0:
        logger.error(f"Loudnorm failed: {stderr.decode()[:500]}")
        # Fallback: just copy with sample rate conversion
        import shutil
        shutil.copy(input_path, output_path)

    return output_path


async def apply_mastering(
    input_path: Path,
    output_path: Path,
    target_lufs: float | None = None,
) -> Path:
    """
    Apply mastering chain: EQ -> Compression -> Limiting -> Loudness Normalize.
    """
    target = target_lufs or settings.target_lufs

    # Mastering chain using ffmpeg
    af_chain = [
        # Gentle high-pass to remove rumble
        "highpass=f=30",
        # Subtle EQ boost around 3kHz for presence
        "equalizer=f=3000:t=q:w=1:g=2",
        # Light compression
        "acompressor=threshold=-20dB:ratio=3:attack=5:release=50",
        # Brick-wall limiter
        "alimiter=limit=-1dB:attack=5:release=50",
        # Final loudness normalization
        f"loudnorm=I={target}:TP=-1.0:LRA=11",
    ]

    cmd = [
        "ffmpeg", "-y",
        "-i", str(input_path),
        "-af", ",".join(af_chain),
        "-ar", str(settings.output_sample_rate),
        str(output_path),
    ]

    logger.info(f"Applying mastering chain to {input_path.name}")

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await proc.communicate()

    if proc.returncode != 0:
        logger.error(f"Mastering failed: {stderr.decode()[:500]}")
        # Fallback to just normalization
        return await normalize_loudness(input_path, output_path, target_lufs)

    return output_path


async def render_youtube_mp4(
    audio_path: Path,
    output_path: Path,
    title: str = "",
    image_path: Path | None = None,
) -> Path:
    """
    Render YouTube-ready MP4 with album art / title card.
    If no image, creates a simple dark gradient background.
    """
    if image_path and image_path.exists():
        # Use provided image
        cmd = [
            "ffmpeg", "-y",
            "-loop", "1",
            "-i", str(image_path),
            "-i", str(audio_path),
            "-c:v", "libx264",
            "-tune", "stillimage",
            "-c:a", "aac",
            "-b:a", "192k",
            "-pix_fmt", "yuv420p",
            "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2",
            "-shortest",
            str(output_path),
        ]
    else:
        # Generate dark gradient background with title text
        title_escaped = title.replace("'", "'\\''").replace(":", "\\:")
        cmd = [
            "ffmpeg", "-y",
            "-f", "lavfi",
            "-i", f"color=c=0x1a1a2e:s=1920x1080:d=1",
            "-i", str(audio_path),
            "-filter_complex",
            f"[0:v]drawtext=text='{title_escaped}':fontsize=48:fontcolor=white:"
            f"x=(w-text_w)/2:y=(h-text_h)/2:fontfile=/System/Library/Fonts/Helvetica.ttc[v]",
            "-map", "[v]",
            "-map", "1:a",
            "-c:v", "libx264",
            "-preset", "medium",
            "-c:a", "aac",
            "-b:a", "192k",
            "-pix_fmt", "yuv420p",
            "-shortest",
            str(output_path),
        ]

    logger.info(f"Rendering YouTube MP4: {output_path.name}")

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await proc.communicate()

    if proc.returncode != 0:
        logger.error(f"MP4 render failed: {stderr.decode()[:500]}")
        raise RuntimeError(f"Failed to render MP4: {stderr.decode()[:200]}")

    return output_path


async def convert_format(
    input_path: Path,
    output_path: Path,
    format: str = "mp3",
    bitrate: str = "320k",
) -> Path:
    """Convert audio to different format."""
    cmd = ["ffmpeg", "-y", "-i", str(input_path)]

    if format == "mp3":
        cmd.extend(["-codec:a", "libmp3lame", "-b:a", bitrate])
    elif format == "flac":
        cmd.extend(["-codec:a", "flac"])
    elif format == "wav":
        cmd.extend(["-codec:a", "pcm_s16le"])
    elif format == "aac":
        cmd.extend(["-codec:a", "aac", "-b:a", bitrate])

    cmd.append(str(output_path))

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    await proc.communicate()

    return output_path
