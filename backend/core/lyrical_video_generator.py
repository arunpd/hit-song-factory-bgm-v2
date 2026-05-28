"""
Hit Song Factory — Lyrical Video Generator
Generates animated lyrical videos from songs using FFmpeg + Pillow.
Outputs both 16:9 (landscape) and 9:16 (portrait) MP4 formats.

No external dependencies beyond FFmpeg and Pillow.
"""

import asyncio
import json
import logging
import math
import os
import random
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont, ImageFilter

logger = logging.getLogger(__name__)

# ── Font Resolution ─────────────────────────────────────────────

def _find_font(preferred: list[str]) -> str | None:
    """Find first available font from a list of candidates."""
    candidates = []
    for name in preferred:
        candidates.append(f"/System/Library/Fonts/{name}")
        candidates.append(f"/System/Library/Fonts/Supplemental/{name}")
        candidates.append(f"/Library/Fonts/{name}")
    for p in candidates:
        if os.path.exists(p):
            return p
    # Fallback: use fc-list to find any matching font
    try:
        result = subprocess.run(
            ["fc-list", ":family=Kohinoor Devanagari"],
            capture_output=True, text=True, timeout=5,
        )
        if result.stdout:
            path = result.stdout.split(":")[0].strip()
            if os.path.exists(path):
                return path
    except Exception:
        pass
    return None


# Resolve best available font at module load
_FONT_PRIMARY = _find_font([
    "Kohinoor.ttc",
    "DevanagariMT.ttc",
    "Arial Unicode.ttf",
    "Helvetica.ttc",
    "Avenir Next.ttc",
]) or "/System/Library/Fonts/Helvetica.ttc"

logger.info(f"LyricalVideoGenerator using font: {_FONT_PRIMARY}")


# ── Color Palettes ──────────────────────────────────────────────

PALETTES: dict[str, dict[str, tuple[int, int, int]]] = {
    "sunset": {
        "bg1": (255, 107, 53), "bg2": (247, 197, 159), "bg3": (255, 241, 230),
        "accent": (255, 140, 66), "text": (255, 255, 255), "shadow": (196, 69, 105),
        "glow": (255, 200, 150),
    },
    "ocean": {
        "bg1": (0, 119, 182), "bg2": (0, 180, 216), "bg3": (144, 224, 239),
        "accent": (72, 202, 228), "text": (255, 255, 255), "shadow": (2, 62, 138),
        "glow": (100, 220, 255),
    },
    "neon": {
        "bg1": (13, 13, 13), "bg2": (26, 26, 46), "bg3": (22, 33, 62),
        "accent": (233, 69, 96), "text": (255, 255, 255), "shadow": (255, 107, 107),
        "glow": (233, 69, 96),
    },
    "forest": {
        "bg1": (45, 106, 79), "bg2": (82, 183, 136), "bg3": (216, 243, 220),
        "accent": (149, 213, 178), "text": (255, 255, 255), "shadow": (27, 67, 50),
        "glow": (180, 255, 200),
    },
    "royal": {
        "bg1": (60, 9, 108), "bg2": (123, 44, 191), "bg3": (199, 125, 255),
        "accent": (224, 170, 255), "text": (255, 255, 255), "shadow": (90, 24, 154),
        "glow": (200, 150, 255),
    },
    "gold": {
        "bg1": (184, 134, 11), "bg2": (218, 165, 32), "bg3": (255, 215, 0),
        "accent": (255, 236, 139), "text": (61, 44, 0), "shadow": (139, 105, 20),
        "glow": (255, 220, 100),
    },
    "midnight": {
        "bg1": (15, 23, 42), "bg2": (30, 41, 59), "bg3": (51, 65, 85),
        "accent": (99, 102, 241), "text": (255, 255, 255), "shadow": (15, 23, 42),
        "glow": (129, 140, 248),
    },
    "cherry": {
        "bg1": (157, 23, 77), "bg2": (219, 39, 119), "bg3": (251, 113, 133),
        "accent": (244, 114, 182), "text": (255, 255, 255), "shadow": (131, 24, 67),
        "glow": (255, 150, 200),
    },
}


# ── Lyrics Parsing ──────────────────────────────────────────────

class LyricLine:
    def __init__(self, text: str, section_type: str, section_label: str, index: int):
        self.text = text.strip()
        self.section_type = section_type.lower()
        self.section_label = section_label.strip()
        self.index = index
        self.start_time: float = 0.0
        self.end_time: float = 0.0


def parse_lyrics(text: str) -> list[LyricLine]:
    """Parse lyrics text into timed lyric lines."""
    lines: list[LyricLine] = []
    current_section_type = "intro"
    current_section_label = "Intro"
    line_idx = 0

    for raw_line in text.split("\n"):
        line = raw_line.strip()
        if not line:
            continue

        # Section header like [Verse], [Chorus], [Bridge]
        match = re.match(r"^\[(.*?)\]$", line)
        if match:
            label = match.group(1).strip()
            current_section_label = label
            # Normalize section type
            lower = label.lower()
            if "verse" in lower:
                current_section_type = "verse"
            elif "chorus" in lower:
                current_section_type = "chorus"
            elif "bridge" in lower:
                current_section_type = "bridge"
            elif "pre" in lower:
                current_section_type = "pre_chorus"
            elif "intro" in lower:
                current_section_type = "intro"
            elif "outro" in lower:
                current_section_type = "outro"
            elif "hook" in lower:
                current_section_type = "hook"
            else:
                current_section_type = lower.replace(" ", "_")
            continue

        # Actual lyric line
        lines.append(LyricLine(
            text=line,
            section_type=current_section_type,
            section_label=current_section_label,
            index=line_idx,
        ))
        line_idx += 1

    return lines


def compute_timing(lines: list[LyricLine], total_duration: float, bpm: int = 100) -> list[LyricLine]:
    """Distribute lyric lines across total audio duration using syllable-weighted timing.

    Each line gets time proportional to its word/syllable count.
    Short instrumental gaps are inserted between sections.
    """
    if not lines:
        return lines

    INTRO_TIME = 2.0
    OUTRO_TIME = 2.0
    MIN_LINE_TIME = 1.8
    MAX_LINE_TIME = 7.0
    SECTION_GAP = 1.5  # Small pause between sections

    available = max(total_duration - INTRO_TIME - OUTRO_TIME, len(lines) * MIN_LINE_TIME)

    # --- Count "syllables" per line ---
    # For Hindi/Devanagari: character count is a decent syllable proxy
    # For English: word count × ~1.3 syllables/word average
    def count_syllables(text: str) -> int:
        t = text.strip()
        if not t:
            return 1
        # Detect if mostly Devanagari
        devanagari_chars = sum(1 for c in t if '\u0900' <= c <= '\u097f')
        if devanagari_chars > len(t) * 0.3:
            # Devanagari: each character ≈ 1 syllable
            return max(2, devanagari_chars)
        # English/Latin: word count × 1.3
        words = len(t.split())
        return max(1, int(words * 1.3))

    syllable_counts = [count_syllables(line.text) for line in lines]
    total_syllables = sum(syllable_counts)

    if total_syllables == 0:
        total_syllables = len(lines)
        syllable_counts = [1] * len(lines)

    # --- Calculate raw proportional times ---
    raw_times: list[float] = []
    for sc in syllable_counts:
        t = (sc / total_syllables) * available
        raw_times.append(t)

    # --- Apply min/max clamping ---
    # First pass: enforce minimums
    adjusted = [max(MIN_LINE_TIME, t) for t in raw_times]
    extra = sum(adjusted) - sum(raw_times)

    # If we exceeded available time, scale everything down proportionally
    if sum(adjusted) > available:
        scale = available / sum(adjusted)
        adjusted = [t * scale for t in adjusted]
        # Re-enforce minimums (this may slightly exceed available, acceptable)
        adjusted = [max(MIN_LINE_TIME, t) for t in adjusted]

    # Enforce maximums and redistribute excess
    final_times: list[float] = []
    excess = 0.0
    for t in adjusted:
        if t > MAX_LINE_TIME:
            excess += t - MAX_LINE_TIME
            final_times.append(MAX_LINE_TIME)
        else:
            final_times.append(t)

    # Redistribute excess to lines under max
    if excess > 0:
        under_max = [(i, t) for i, t in enumerate(final_times) if t < MAX_LINE_TIME - 0.5]
        if under_max:
            share = excess / len(under_max)
            for i, _ in under_max:
                final_times[i] = min(MAX_LINE_TIME, final_times[i] + share)

    # --- Assign timestamps with section gaps ---
    current_time = INTRO_TIME
    prev_section = ""
    for i, line in enumerate(lines):
        # Insert small gap when section changes
        if line.section_type != prev_section and prev_section != "" and line.section_type not in ("intro", "outro"):
            current_time += SECTION_GAP
        prev_section = line.section_type

        line.start_time = current_time
        line.end_time = current_time + final_times[i]
        current_time = line.end_time

    # Make sure last line doesn't exceed song duration
    last = lines[-1]
    if last.end_time > total_duration - OUTRO_TIME:
        last.end_time = total_duration - OUTRO_TIME

    return lines


# ── PNG Frame Generation ────────────────────────────────────────

def _hex(c: tuple[int, int, int]) -> str:
    return f"#{c[0]:02x}{c[1]:02x}{c[2]:02x}"


def _to_ffmpeg_color(c: tuple[int, int, int]) -> str:
    return f"0x{c[0]:02x}{c[1]:02x}{c[2]:02x}"


def generate_text_overlay(
    text: str,
    section_label: str,
    width: int,
    height: int,
    palette: dict[str, tuple[int, int, int]],
    font_path: str,
    is_portrait: bool = False,
) -> Image.Image:
    """Generate a transparent PNG with styled lyric text."""
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))

    # Font sizes scale with video dimensions
    base_size = int(height * (0.072 if not is_portrait else 0.062))
    label_size = int(height * 0.024)

    try:
        font = ImageFont.truetype(font_path, base_size)
        label_font = ImageFont.truetype(font_path, label_size)
    except Exception:
        font = ImageFont.load_default()
        label_font = ImageFont.load_default()

    draw = ImageDraw.Draw(img)

    # ── Wrap text if too long ──
    max_chars = 42 if not is_portrait else 26
    if len(text) > max_chars:
        words = text.split()
        lines_text: list[str] = []
        current = ""
        for w in words:
            if len(current) + len(w) + 1 <= max_chars:
                current += (" " if current else "") + w
            else:
                if current:
                    lines_text.append(current)
                current = w
        if current:
            lines_text.append(current)
    else:
        lines_text = [text]

    # ── Measure total text block height ──
    line_heights = []
    total_text_h = 0
    for lt in lines_text:
        bbox = draw.textbbox((0, 0), lt, font=font)
        lh = bbox[3] - bbox[1]
        line_heights.append(lh)
        total_text_h += lh
    total_text_h += (len(lines_text) - 1) * int(base_size * 0.4)  # line spacing

    start_y = (height - total_text_h) // 2 - int(height * 0.03)

    # ── Large soft glow orb behind the text block ──
    orb_w = int(width * 0.75)
    orb_h = int(height * 0.3)
    orb_x = (width - orb_w) // 2
    orb_y = start_y - int(height * 0.02)
    orb = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    orb_draw = ImageDraw.Draw(orb)
    glow_c = palette["glow"]
    # Multi-layer soft orb
    for s in range(5, 0, -1):
        ratio = s / 5
        alpha = int(25 * ratio * ratio)
        cr = int(glow_c[0] * 0.6 + palette["bg1"][0] * 0.4)
        cg = int(glow_c[1] * 0.6 + palette["bg1"][1] * 0.4)
        cb = int(glow_c[2] * 0.6 + palette["bg1"][2] * 0.4)
        orb_draw.ellipse(
            [orb_x + orb_w * (1 - ratio) * 0.5,
             orb_y + orb_h * (1 - ratio) * 0.5,
             orb_x + orb_w * (1 + ratio) * 0.5,
             orb_y + orb_h * (1 + ratio) * 0.5],
            fill=(cr, cg, cb, alpha),
        )
    orb = orb.filter(ImageFilter.GaussianBlur(radius=max(width, height) // 15))
    img = Image.alpha_composite(img, orb)
    draw = ImageDraw.Draw(img)

    # ── Decorative accent line above text ──
    line_y = start_y - int(height * 0.035)
    line_w = min(width * 0.15, 120)
    line_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    l_draw = ImageDraw.Draw(line_layer)
    lx = (width - line_w) // 2
    l_draw.rounded_rectangle(
        [lx, line_y, lx + line_w, line_y + int(height * 0.006)],
        radius=int(height * 0.003),
        fill=palette["accent"] + (180,),
    )
    line_layer = line_layer.filter(ImageFilter.GaussianBlur(radius=3))
    img = Image.alpha_composite(img, line_layer)
    draw = ImageDraw.Draw(img)

    # ── Draw each wrapped line ──
    for i, lt in enumerate(lines_text):
        bbox = draw.textbbox((0, 0), lt, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        x = (width - tw) // 2
        y = start_y + sum(line_heights[:i]) + i * int(base_size * 0.4)

        # Multi-layer glow behind text
        for glow_radius in (20, 14, 8):
            glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
            g_draw = ImageDraw.Draw(glow)
            alpha = int(40 * (glow_radius / 20))
            g_draw.text((x, y), lt, font=font, fill=palette["glow"] + (alpha,))
            glow = glow.filter(ImageFilter.GaussianBlur(radius=glow_radius))
            img = Image.alpha_composite(img, glow)
            draw = ImageDraw.Draw(img)

        # Thick stroke (outline) for readability against busy backgrounds
        stroke_color = palette["shadow"]
        for dx, dy in [(-4, -4), (-4, 4), (4, -4), (4, 4),
                        (-4, 0), (4, 0), (0, -4), (0, 4),
                        (-2, -2), (-2, 2), (2, -2), (2, 2)]:
            draw.text((x + dx, y + dy), lt, font=font, fill=stroke_color)

        # Main text
        draw.text((x, y), lt, font=font, fill=palette["text"])

    # ── Section label badge (pill-shaped) at bottom ──
    label = section_label.upper()
    lbbox = draw.textbbox((0, 0), label, font=label_font)
    lw = lbbox[2] - lbbox[0]
    lh = lbbox[3] - lbbox[1]
    ly = int(height * 0.86)
    pad_x = int(height * 0.018)
    pad_y = int(height * 0.008)

    # Badge background
    badge = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    b_draw = ImageDraw.Draw(badge)
    badge_x = (width - (lw + pad_x * 2)) // 2
    badge_y = ly - pad_y
    b_draw.rounded_rectangle(
        [badge_x, badge_y,
         badge_x + lw + pad_x * 2, badge_y + lh + pad_y * 2],
        radius=int(height * 0.015),
        fill=palette["accent"] + (40,),
        outline=palette["accent"] + (100,),
        width=1,
    )
    # Badge glow
    bglow = badge.filter(ImageFilter.GaussianBlur(radius=8))
    img = Image.alpha_composite(img, bglow)
    img = Image.alpha_composite(img, badge)
    draw = ImageDraw.Draw(img)
    draw.text(((width - lw) // 2, ly), label, font=label_font, fill=palette["accent"])

    return img


def generate_title_card(
    title: str,
    artist: str,
    width: int,
    height: int,
    palette: dict[str, tuple[int, int, int]],
    font_path: str,
) -> Image.Image:
    """Generate title card PNG."""
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    title_size = int(height * 0.08)
    artist_size = int(height * 0.035)

    try:
        title_font = ImageFont.truetype(font_path, title_size)
        artist_font = ImageFont.truetype(font_path, artist_size)
    except Exception:
        title_font = ImageFont.load_default()
        artist_font = ImageFont.load_default()

    # Title glow
    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    g_draw = ImageDraw.Draw(glow)
    tbbox = g_draw.textbbox((0, 0), title, font=title_font)
    tw = tbbox[2] - tbbox[0]
    th = tbbox[3] - tbbox[1]
    tx = (width - tw) // 2
    ty = (height - th) // 2 - int(height * 0.04)
    g_draw.text((tx, ty), title, font=title_font, fill=palette["glow"] + (120,))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=18))
    img = Image.alpha_composite(img, glow)
    draw = ImageDraw.Draw(img)

    # Title stroke + text
    for dx, dy in [(-3, -3), (-3, 3), (3, -3), (3, 3), (-3, 0), (3, 0), (0, -3), (0, 3)]:
        draw.text((tx + dx, ty + dy), title, font=title_font, fill=palette["shadow"])
    draw.text((tx, ty), title, font=title_font, fill=palette["text"])

    # Artist
    abbox = draw.textbbox((0, 0), artist, font=artist_font)
    aw = abbox[2] - abbox[0]
    ay = ty + th + int(height * 0.03)
    draw.text(((width - aw) // 2, ay), artist, font=artist_font, fill=palette["accent"])

    return img


def generate_end_card(
    title: str,
    width: int,
    height: int,
    palette: dict[str, tuple[int, int, int]],
    font_path: str,
) -> Image.Image:
    """Generate end card PNG."""
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    t_size = int(height * 0.045)
    s_size = int(height * 0.025)

    try:
        t_font = ImageFont.truetype(font_path, t_size)
        s_font = ImageFont.truetype(font_path, s_size)
    except Exception:
        t_font = ImageFont.load_default()
        s_font = ImageFont.load_default()

    text = f"♪ {title}"
    tbbox = draw.textbbox((0, 0), text, font=t_font)
    tw = tbbox[2] - tbbox[0]
    th = tbbox[3] - tbbox[1]
    tx = (width - tw) // 2
    ty = (height - th) // 2 - int(height * 0.02)

    for dx, dy in [(-2, -2), (-2, 2), (2, -2), (2, 2)]:
        draw.text((tx + dx, ty + dy), text, font=t_font, fill=palette["shadow"])
    draw.text((tx, ty), text, font=t_font, fill=palette["text"])

    sub = "Hit Song Factory"
    sbbox = draw.textbbox((0, 0), sub, font=s_font)
    sw = sbbox[2] - sbbox[0]
    draw.text(((width - sw) // 2, ty + th + int(height * 0.02)), sub, font=s_font, fill=palette["accent"])

    return img


# ── Rich Animated Background (FFmpeg native with pre-rendered blobs) ──

def _generate_blob_png(path: Path, size: int, color: tuple[int, int, int]) -> None:
    """Generate a soft radial blob PNG for FFmpeg overlay."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    cx, cy = size // 2, size // 2
    for s in range(8, 0, -1):
        ratio = s / 8
        alpha = int(65 * ratio * ratio)
        r = cx * ratio
        cr = color[0]
        cg = color[1]
        cb = color[2]
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(cr, cg, cb, alpha))
    img = img.filter(ImageFilter.GaussianBlur(radius=size * 0.18))
    img.save(path, "PNG")


async def render_animated_background(
    output_path: Path,
    width: int,
    height: int,
    duration: float,
    palette: dict[str, tuple[int, int, int]],
) -> Path:
    """Render rich animated background using FFmpeg with pre-rendered blobs.

    Uses hue-rotated base + 5 drifting soft blobs + blur/noise.
    Much faster than Pillow frame generation — native FFmpeg compositing.
    """
    tmp_dir = output_path.parent / f"bg_tmp_{width}x{height}"
    tmp_dir.mkdir(exist_ok=True)

    # 1. Pre-generate blob PNGs (one-time Pillow work)
    blob_configs = [
        {"color": palette["bg1"], "size": int(max(width, height) * 0.55), "sx": 0.35, "sy": 0.25, "ax": 0.20, "ay": 0.14, "px": 0.0, "py": 1.5},
        {"color": palette["bg2"], "size": int(max(width, height) * 0.65), "sx": 0.28, "sy": 0.38, "ax": 0.24, "ay": 0.16, "px": 2.3, "py": 0.7},
        {"color": palette["bg3"], "size": int(max(width, height) * 0.50), "sx": 0.45, "sy": 0.22, "ax": 0.16, "ay": 0.20, "px": 1.2, "py": 3.2},
        {"color": palette["accent"], "size": int(max(width, height) * 0.40), "sx": 0.55, "sy": 0.45, "ax": 0.22, "ay": 0.12, "px": 3.8, "py": 2.5},
        {"color": palette["glow"], "size": int(max(width, height) * 0.45), "sx": 0.22, "sy": 0.55, "ax": 0.14, "ay": 0.22, "px": 0.9, "py": 2.0},
    ]

    blob_paths: list[Path] = []
    for i, cfg in enumerate(blob_configs):
        bp = tmp_dir / f"blob_{i}.png"
        if not bp.exists():
            _generate_blob_png(bp, cfg["size"], cfg["color"])
        blob_paths.append(bp)

    c1 = _hex(palette["bg1"])

    # 2. Build FFmpeg filter_complex
    # Inputs: [0] base color, [1..5] blob overlays
    # Chain: hue-rotate base -> overlay blobs -> gblur + noise -> yuv420p

    inputs = [
        "ffmpeg", "-y",
        "-f", "lavfi", "-i", f"color=c={c1}:s={width}x{height}:d={duration}",
    ]
    for bp in blob_paths:
        inputs += ["-i", str(bp)]

    # Hue rotate the base color
    filters = "[0:v]hue=H=2*PI*t/22:s=0.5[base];"

    # Overlay blobs one by one with animated positions
    prev = "base"
    for i, cfg in enumerate(blob_configs):
        idx = i + 1  # input index for this blob
        ax = int(cfg["ax"] * width)
        ay = int(cfg["ay"] * height)
        sx = cfg["sx"]
        sy = cfg["sy"]
        px = cfg["px"]
        py = cfg["py"]
        filters += (
            f"[{prev}][{idx}:v]"
            f"overlay=x='({width}/2)+{ax}*sin({sx}*t+{px})-overlay_w/2':"
            f"y='({height}/2)+{ay}*cos({sy}*t+{py})-overlay_h/2'"
            f":format=auto[ov{i}];"
        )
        prev = f"ov{i}"

    # Final effects
    final_idx = len(blob_configs) - 1
    filters += (
        f"[ov{final_idx}]"
        f"gblur=sigma={max(1, min(width, height) // 380)},"
        f"noise=alls=4:allf=t+a,"
        f"format=yuv420p"
        f"[out]"
    )

    cmd = inputs + [
        "-filter_complex", filters,
        "-map", "[out]",
        "-t", str(duration),
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(output_path),
    ]

    logger.info(f"Rendering animated background: {width}x{height} @ {duration:.0f}s")
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await proc.communicate()

    # Cleanup blob PNGs
    try:
        for bp in blob_paths:
            bp.unlink()
    except Exception:
        pass

    if proc.returncode != 0:
        err = stderr.decode()[:600]
        logger.error(f"Background render failed: {err}")
        # Fallback: hue-rotated single color
        cmd2 = [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", f"color=c={c1}:s={width}x{height}:d={duration}",
            "-vf", f"hue=H=2*PI*t/15:s=0.6,gblur=sigma={max(1, min(width, height) // 400)},noise=alls=5:allf=t+a,format=yuv420p",
            "-t", str(duration),
            "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-pix_fmt", "yuv420p",
            str(output_path),
        ]
        proc2 = await asyncio.create_subprocess_exec(*cmd2, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
        _, stderr2 = await proc2.communicate()
        if proc2.returncode != 0:
            logger.error(f"Fallback also failed: {stderr2.decode()[:300]}")
            # Ultra-fallback
            cmd3 = [
                "ffmpeg", "-y",
                "-f", "lavfi", "-i", f"color=c={c1}:s={width}x{height}:d={duration}",
                "-t", str(duration),
                "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-pix_fmt", "yuv420p",
                str(output_path),
            ]
            proc3 = await asyncio.create_subprocess_exec(*cmd3, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
            await proc3.communicate()

    return output_path


# ── Video Composition ───────────────────────────────────────────

async def composite_lyrical_video(
    background_path: Path,
    audio_path: Path,
    lines: list[LyricLine],
    overlays_dir: Path,
    output_path: Path,
    width: int,
    height: int,
    duration: float,
) -> Path:
    """Composite background + lyric overlays + audio into final MP4.

    Uses a frame-sequence approach instead of chained overlays for
    massive performance improvement on long songs.
    """
    FPS = 30

    # Step 1: Build frame-sequence directory for the overlay stream
    frame_dir = overlays_dir / "frames"
    frame_dir.mkdir(exist_ok=True)

    # Clear old frames
    for f in frame_dir.glob("*.png"):
        f.unlink()

    frame_idx = 0

    # Title card: 2 seconds
    title_png = overlays_dir / "title.png"
    title_frames = int(FPS * 2.0)
    if title_png.exists():
        for _ in range(title_frames):
            dst = frame_dir / f"frame_{frame_idx:06d}.png"
            shutil.copy2(title_png, dst)
            frame_idx += 1

    # Each lyric line: exact duration seconds
    for line in lines:
        line_png = overlays_dir / f"line_{line.index:04d}.png"
        if not line_png.exists():
            continue
        line_duration = line.end_time - line.start_time
        line_frames = max(1, int(FPS * line_duration))
        for _ in range(line_frames):
            dst = frame_dir / f"frame_{frame_idx:06d}.png"
            shutil.copy2(line_png, dst)
            frame_idx += 1

    # End card: 2 seconds
    end_png = overlays_dir / "end.png"
    end_frames = int(FPS * 2.0)
    if end_png.exists():
        for _ in range(end_frames):
            dst = frame_dir / f"frame_{frame_idx:06d}.png"
            shutil.copy2(end_png, dst)
            frame_idx += 1

    # Pad or trim to match total expected frames
    expected_frames = int(FPS * duration)
    actual_frames = frame_idx

    if actual_frames == 0:
        # No overlays at all — just mux background + audio
        cmd = [
            "ffmpeg", "-y",
            "-i", str(background_path),
            "-i", str(audio_path),
            "-t", str(duration),
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "192k",
            "-movflags", "+faststart",
            "-shortest",
            str(output_path),
        ]
        proc = await asyncio.create_subprocess_exec(*cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE)
        _, stderr = await proc.communicate()
        if proc.returncode != 0:
            raise RuntimeError(f"Muxing failed: {stderr.decode()[:300]}")
        return output_path

    # Step 2: Build the overlay stream from frame sequence
    # Then compose with background + audio in single pass
    logger.info(f"Building overlay stream from {actual_frames} frames...")

    # Build FFmpeg command: frame sequence -> overlay -> encode
    cmd = [
        "ffmpeg", "-y",
        # Stream 0: background
        "-i", str(background_path),
        # Stream 1: frame sequence (overlay)
        "-framerate", str(FPS),
        "-i", str(frame_dir / "frame_%06d.png"),
        # Stream 2: audio
        "-i", str(audio_path),
        "-filter_complex",
        # Overlay frames on background; trim/pad overlay to match duration
        f"[0:v][1:v]overlay=0:0:shortest=1[vo];[vo]format=yuv420p[video]",
        "-map", "[video]",
        "-map", "2:a",
        "-t", str(duration),
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "aac",
        "-b:a", "192k",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        "-shortest",
        str(output_path),
    ]

    logger.info(f"Composing lyrics overlay on background (single-pass, {actual_frames} frames)...")
    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await proc.communicate()

    if proc.returncode != 0:
        err = stderr.decode()[:800]
        logger.error(f"Composition failed: {err}")
        raise RuntimeError(f"Video composition failed: {err[:200]}")

    # Cleanup frame directory
    try:
        shutil.rmtree(frame_dir)
    except Exception:
        pass

    return output_path


# ── Main Generator ──────────────────────────────────────────────

class LyricalVideoGenerator:
    """Generate animated lyrical videos from song + lyrics."""

    FORMATS = {
        "landscape": {"width": 1920, "height": 1080, "ratio": "16:9", "filename": "lyrical_video_16x9.mp4"},
        "portrait": {"width": 1080, "height": 1920, "ratio": "9:16", "filename": "lyrical_video_9x16.mp4"},
    }

    def __init__(self, output_dir: Path):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.font_path = _FONT_PRIMARY

    async def generate(
        self,
        song_id: str,
        audio_path: Path,
        lyrics_text: str,
        title: str = "Hit Song",
        artist: str = "Hit Song Factory",
        palette_name: str = "neon",
        duration: int | None = None,
    ) -> dict[str, str]:
        """
        Generate lyrical video in both 16:9 and 9:16 formats.
        Returns dict of format_name -> output_path.
        """
        if not audio_path.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        # Determine duration
        if duration is None:
            duration = await self._get_audio_duration(audio_path)
        duration = max(duration, 10)

        # Parse & time lyrics (pass BPM if we can infer it; default 100)
        lines = parse_lyrics(lyrics_text)
        if not lines:
            lines = [LyricLine("♪", "music", "Music", 0)]
        lines = compute_timing(lines, float(duration), bpm=100)

        palette = PALETTES.get(palette_name, PALETTES["neon"])
        job_dir = self.output_dir / song_id
        job_dir.mkdir(parents=True, exist_ok=True)

        results: dict[str, str] = {}

        for fmt_name, fmt in self.FORMATS.items():
            w, h = fmt["width"], fmt["height"]
            is_portrait = fmt_name == "portrait"

            logger.info(f"Generating {fmt_name} ({w}x{h}) lyrical video...")

            # Temporary working dir for this format
            tmp_dir = job_dir / f"tmp_{fmt_name}"
            tmp_dir.mkdir(exist_ok=True)

            # 1. Generate overlays
            logger.info(f"Generating {len(lines)} text overlays...")
            for line in lines:
                overlay = generate_text_overlay(
                    text=line.text,
                    section_label=line.section_label,
                    width=w,
                    height=h,
                    palette=palette,
                    font_path=self.font_path,
                    is_portrait=is_portrait,
                )
                overlay.save(tmp_dir / f"line_{line.index:04d}.png")

            # Title & end cards
            title_card = generate_title_card(title, artist, w, h, palette, self.font_path)
            title_card.save(tmp_dir / "title.png")
            end_card = generate_end_card(title, w, h, palette, self.font_path)
            end_card.save(tmp_dir / "end.png")

            # 2. Render animated background
            bg_path = tmp_dir / "background.mp4"
            await render_animated_background(bg_path, w, h, float(duration), palette)

            # 3. Composite everything
            video_path = job_dir / fmt["filename"]
            await composite_lyrical_video(
                background_path=bg_path,
                audio_path=audio_path,
                lines=lines,
                overlays_dir=tmp_dir,
                output_path=video_path,
                width=w,
                height=h,
                duration=float(duration),
            )

            if video_path.exists():
                size_mb = video_path.stat().st_size / 1024 / 1024
                logger.info(f"Video ready: {video_path} ({size_mb:.1f} MB)")
                results[fmt_name] = str(video_path)
            else:
                raise RuntimeError(f"Video generation failed for {fmt_name}")

            # Cleanup temp files (keep background and overlays for debugging? No, clean up)
            try:
                shutil.rmtree(tmp_dir)
            except Exception as e:
                logger.warning(f"Temp cleanup failed: {e}")

        return results

    async def _get_audio_duration(self, audio_path: Path) -> int:
        """Get audio duration in seconds using ffprobe."""
        cmd = [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "json",
            str(audio_path),
        ]
        proc = await asyncio.create_subprocess_exec(
            *cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
        )
        stdout, _ = await proc.communicate()
        try:
            data = json.loads(stdout)
            return max(int(float(data["format"]["duration"])), 10)
        except Exception:
            return 60
