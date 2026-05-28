#!/usr/bin/env python3
"""
Hit Song Factory - Automated Song Generation Pipeline
Triggers song generation, polls for completion, tracks history, and manages YouTube metadata.

Usage:
    python3 automation_pipeline.py           # Run once (manual)
    python3 automation_pipeline.py --daemon  # Run continuously with delay between jobs
"""

import json
import os
import sys
import time
import random
import logging
import requests
from datetime import datetime, timezone, timedelta
from pathlib import Path

# ─── Configuration ───────────────────────────────────────────────────────────

BACKEND_URL = os.environ.get("HIT_SONG_BACKEND_URL", "http://localhost:8080")
PROJECT_DIR = Path(__file__).parent.parent
CONCEPT_POOL_FILE = PROJECT_DIR / "scripts" / "concept_pool.json"
HISTORY_FILE = PROJECT_DIR / "scripts" / "history_tracker.json"
STATE_FILE = PROJECT_DIR / "scripts" / "job_state.json"
LOG_FILE = PROJECT_DIR / "logs" / "automation.log"

# How long to wait for a song job (per second of requested duration)
MARGIN_SECONDS = 180  # 3-minute safety margin on top of generation time
MAX_TIMEOUT = 900     # Absolute cap: 15 minutes
MIN_TIMEOUT = 300     # Minimum: 5 minutes
POLL_INTERVAL = 30    # Check every 30 seconds (reduces log noise)
DEFAULT_DURATION = 180  # 3 minutes — faster cycles for automation
DAEMON_DELAY = 120    # Seconds between jobs when running continuously

# ─── Logging ─────────────────────────────────────────────────────────────────

os.makedirs(LOG_FILE.parent, exist_ok=True)
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.FileHandler(LOG_FILE),
        logging.StreamHandler(sys.stdout),
    ],
)
log = logging.getLogger("automation")


# ─── Helpers ─────────────────────────────────────────────────────────────────

def load_json(path):
    with open(path) as f:
        return json.load(f)

def save_json(path, data):
    with open(path, "w") as f:
        json.dump(data, f, indent=2)

def get_state():
    if STATE_FILE.exists():
        return load_json(STATE_FILE)
    return {"status": "idle", "last_job_id": None, "last_completed_at": None}

def save_state(state):
    save_json(STATE_FILE, state)

def should_skip(concept_text):
    """Check if this concept was recently generated (last 50 entries)."""
    history = load_json(HISTORY_FILE)
    recent = history.get("generated_songs", [])[-50:]
    concept_key = concept_text[:80].strip().lower()
    for song in recent:
        existing = song.get("concept", "")[:80].strip().lower()
        if concept_key == existing:
            return True
        # Only skip if concepts share key phrases (8+ common words)
        # Avoid skipping due to shared prefix words like "a", "about", "song", etc.
        common = set(concept_key.split()) & set(existing.split())
        if len(common) >= 8:
            return True
    return False


# ─── Concept Selection ───────────────────────────────────────────────────────

def get_next_concept():
    """Pick the next concept, rotating through categories and skipping used ones."""
    pool = load_json(CONCEPT_POOL_FILE)
    categories = [k for k in pool if k not in ("version", "last_used_index")]
    history = load_json(HISTORY_FILE)
    recent_concepts = [s.get("concept", "")[:80].strip().lower() for s in history.get("generated_songs", [])[-50:]]

    # Try up to 3 random categories before giving up
    for _ in range(3):
        category = random.choice(categories)
        concepts = pool[category]
        # Build per-category last_used_index tracking
        key = f"{category}_last_used_index"
        idx = pool.get(key, -1) + 1

        # Scan forward for a concept not in history
        attempts = 0
        while attempts < len(concepts):
            actual_idx = idx % len(concepts)
            candidate = concepts[actual_idx]["concept"]
            candidate_key = candidate[:80].strip().lower()

            if candidate_key not in recent_concepts:
                # Found a fresh concept — update index and return
                pool[key] = actual_idx
                save_json(CONCEPT_POOL_FILE, pool)
                return concepts[actual_idx], category

            idx += 1
            attempts += 1

        # All concepts in this category are used — reset and try next category
        pool[key] = -1
        save_json(CONCEPT_POOL_FILE, pool)

    log.warning("⚠️  No fresh concepts found in any category — pool may be exhausted")
    return None, None


def expand_concept_pool():
    """Add more concepts to the pool if it's getting small."""
    pool = load_json(CONCEPT_POOL_FILE)
    categories = [k for k in pool if k not in ("version", "last_used_index")]
    for cat in categories:
        if len(pool[cat]) < 10:
            log.warning(f"  ⚠️  {cat} category has only {len(pool[cat])} concepts — consider adding more")
    return pool


# ─── API Interaction ─────────────────────────────────────────────────────────

def generate_song(concept, genre, voice, mood=None, bpm=None, duration=None, category="bollywood"):
    """Send a generation request to the backend API."""
    payload = {
        "concept": concept,
        "genre": genre,
        "voice": voice,
        "mood": mood,
        "bpm": bpm,
        "duration": duration or DEFAULT_DURATION,
        "language": "hi" if category != "remix" else None,
        "custom_lyrics": None,
        "custom_lyrics_instructions": None,
        "audio_format": "mp3",
        "do_mastering": True,
        "do_stem_separation": False,
        "render_youtube": False,
        "youtube_title": None,
        "image_path": None,
    }
    try:
        resp = requests.post(f"{BACKEND_URL}/api/generate", json=payload, timeout=10)
        resp.raise_for_status()
        data = resp.json()
        return data.get("job_id"), data.get("message", "")
    except requests.exceptions.RequestException as e:
        log.error(f"  ✗ API error: {e}")
        return None, str(e)

def poll_job(job_id, requested_duration):
    """Poll the backend for job completion. Timeout scales with duration."""
    # Dynamic timeout: song duration + margin, capped
    timeout = min(max(requested_duration * 2 + MARGIN_SECONDS, MIN_TIMEOUT), MAX_TIMEOUT)
    start = time.time()
    last_status = None
    while time.time() - start < timeout:
        try:
            resp = requests.get(f"{BACKEND_URL}/api/jobs/{job_id}", timeout=10)
            resp.raise_for_status()
            data = resp.json()
            status = data.get("status")
            progress = data.get("progress", "")

            # Only log on status change or every 2 minutes
            if status != last_status:
                log.info(f"  ℹ Job {job_id}: {status} — {progress}")
                last_status = status

            if status == "completed":
                return data
            elif status == "failed":
                log.error(f"  ✗ Job {job_id} failed: {progress}")
                return None
            elif status in ("generating_lyrics", "generating_music", "processing", "queued"):
                elapsed = int(time.time() - start)
                log.info(f"  ⏳ Job {job_id} ({elapsed}s elapsed): {progress}")
            else:
                log.info(f"  ℹ Job {job_id}: {status} — {progress}")

            time.sleep(POLL_INTERVAL)
        except requests.exceptions.RequestException as e:
            log.warning(f"  ⚠️  Poll error: {e}")
            time.sleep(POLL_INTERVAL)

    log.error(f"  ✗ Job {job_id} timed out after {int(time.time() - start)}s (limit: {timeout}s)")
    return None


# ─── YouTube Metadata ────────────────────────────────────────────────────────

def generate_youtube_title(song_title, concept, category):
    title = song_title or "New Song"
    if category == "remix":
        return f"🎵 {title} | Old Hindi Melodies × Modern Beats | Hit Song Factory AI Remix"
    elif category == "marathi":
        return f"🎵 {title} | नवीन मराठी गाणी | Marathi Hit Song | Hit Song Factory AI"
    else:
        return f"🎵 {title} | नवीन बॉलीवुड गीत | Bollywood Hit Song | Hit Song Factory AI"

def generate_youtube_description(concept, result):
    genre_name = result.get("genre", "Unknown")
    bpm = result.get("bpm", "N/A")
    key = result.get("key", "N/A")
    duration = result.get("duration", "N/A")
    return f"""🎵 AI-Generated Song by Hit Song Factory

Title: {result.get('title', 'Custom Song')}
Genre: {genre_name}
Voice: {result.get('voice', 'N/A')}
BPM: {bpm} | Key: {key} | Duration: {duration}s

Concept: {concept}

Generated using Hit Song Factory's AI pipeline.
All music is AI-generated and created for entertainment purposes.

#AISong #HitSongFactory #AIGeneratedMusic #NewSong"""

def generate_tags(concept, category):
    base_tags = ["AI Music", "Hit Song Factory", "AIGenerated", "NewSong"]
    if category == "bollywood":
        base_tags.extend(["Bollywood", "Hindi Song", "BollywoodMusic", "DesiMusic", "IndianMusic"])
    elif category == "marathi":
        base_tags.extend(["MarathiSong", "MarathiMusic", "Maharashtra", "MarathiHit", "FolkFusion"])
    elif category == "remix":
        base_tags.extend(["Remix", "OldHindiRemix", "BollywoodRemix", "Fusion", "ElectronicFusion"])
    return base_tags


# ─── History ─────────────────────────────────────────────────────────────────

def save_song_result(job_data, concept, category):
    """Save the song result to history."""
    history = load_json(HISTORY_FILE)
    result = job_data.get("result", {})
    entry = {
        "job_id": job_data.get("job_id"),
        "title": result.get("title", "Custom Song"),
        "genre": job_data.get("request", {}).get("genre"),
        "voice": job_data.get("request", {}).get("voice"),
        "category": category,
        "concept": concept,
        "audio_file": result.get("audio_file"),
        "lyrics_file": result.get("lyrics_file"),
        "bpm": result.get("bpm"),
        "key": result.get("key"),
        "duration": result.get("duration"),
        "completed_at": datetime.now(timezone.utc).isoformat(),
        "youtube_title": generate_youtube_title(result.get("title", ""), concept, category),
        "youtube_description": generate_youtube_description(concept, result),
        "tags": generate_tags(concept, category),
    }
    history["generated_songs"].append(entry)
    # Keep only last 50 entries
    if len(history["generated_songs"]) > 50:
        history["generated_songs"] = history["generated_songs"][-50:]
    save_json(HISTORY_FILE, history)
    return entry


# ─── Main Loop ───────────────────────────────────────────────────────────────

def run_one_cycle():
    """Run a single automation cycle. Returns True if a song was generated."""
    state = get_state()

    # Check if a previous job is still running
    if state["status"] == "processing":
        log.warning(f"⚠️  Previous job {state['last_job_id']} still in state '{state['status']}'. Resetting.")
        save_state({"status": "idle", "last_job_id": None, "last_completed_at": None})

    # Get next concept
    concept_data, category = get_next_concept()
    if concept_data is None:
        log.warning("⚠️  No fresh concepts available — pool exhausted")
        return False

    concept = concept_data["concept"]
    genre = concept_data["genre"]
    voice = concept_data["voice"]
    mood = concept_data.get("mood")
    bpm = concept_data.get("bpm")
    duration = concept_data.get("duration") or DEFAULT_DURATION

    log.info("=" * 60)
    log.info(f"📝 Category: {category}")
    log.info(f"🎯 Concept: {concept[:80]}...")
    log.info(f"🎸 Genre: {genre} | Voice: {voice} | BPM: {bpm} | Duration: {duration}s")

    # Generate song
    log.info(f"\n🚀 Generating song...")
    job_id, msg = generate_song(concept, genre, voice, mood, bpm, duration, category)

    if not job_id:
        log.error(f"✗ Failed to start generation: {msg}")
        save_state({"status": "idle", "last_job_id": None, "last_completed_at": None})
        return False

    log.info(f"  ✓ Job started: {job_id}")
    save_state({"status": "processing", "last_job_id": job_id, "last_completed_at": None})

    # Poll for completion
    log.info(f"\n⏳ Waiting for completion (max {MAX_TIMEOUT // 60} min)...")
    result = poll_job(job_id, duration)

    if result:
        log.info(f"\n✅ Song generated successfully!")
        log.info(f"   Title: {result.get('result', {}).get('title', 'N/A')}")
        log.info(f"   Audio: {result.get('result', {}).get('audio_file', 'N/A')}")
        log.info(f"   Lyrics: {result.get('result', {}).get('lyrics_file', 'N/A')}")

        # Save to history
        entry = save_song_result(result, concept, category)
        log.info(f"\n📋 YouTube Title: {entry['youtube_title']}")
        log.info(f"🏷️  Tags: {', '.join(entry['tags'])}")

        save_state({"status": "idle", "last_job_id": job_id, "last_completed_at": datetime.now(timezone.utc).isoformat()})
        return True
    else:
        log.error(f"\n✗ Job {job_id} failed or timed out.")
        save_state({"status": "idle", "last_job_id": None, "last_completed_at": None})
        return False


def main():
    import argparse
    parser = argparse.ArgumentParser(description="Hit Song Factory Automation Pipeline")
    parser.add_argument("--daemon", action="store_true", help="Run continuously with delays between jobs")
    args = parser.parse_args()

    log.info("=" * 60)
    log.info("🎵 Hit Song Factory - Automation Pipeline")
    log.info(f"🕐 {datetime.now(timezone.utc).isoformat()}")
    log.info("=" * 60)

    expand_concept_pool()

    cycle = 0
    while True:
        cycle += 1
        log.info(f"\n{'=' * 60}")
        log.info(f"🔄 Cycle #{cycle}")
        log.info(f"{'=' * 60}")

        try:
            run_one_cycle()
        except Exception as e:
            log.exception(f"✗ Unexpected error in cycle #{cycle}: {e}")

        if not args.daemon:
            break

        log.info(f"\n💤 Waiting {DAEMON_DELAY}s before next cycle...")
        time.sleep(DAEMON_DELAY)


if __name__ == "__main__":
    main()
