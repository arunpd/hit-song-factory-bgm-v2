#!/usr/bin/env python3
"""
Hit Song Factory - Status Dashboard
Shows current state of all services, jobs, and generated songs.
"""

import json
import os
import sys
import requests
from datetime import datetime, timezone
from pathlib import Path

BACKEND_URL = os.environ.get("HIT_SONG_BACKEND_URL", "http://localhost:8080")
PROJECT_DIR = Path(__file__).parent.parent
HISTORY_FILE = PROJECT_DIR / "scripts" / "history_tracker.json"
STATE_FILE = PROJECT_DIR / "scripts" / "job_state.json"
CONCEPT_POOL_FILE = PROJECT_DIR / "scripts" / "concept_pool.json"


def get_status():
    lines = []
    
    # ─── Services ───────────────────────────────────────────────
    lines.append("=" * 60)
    lines.append("🎵 HIT SONG FACTORY - STATUS DASHBOARD")
    lines.append(f"🕐 {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}")
    lines.append("=" * 60)
    lines.append("")
    
    # ACE-Step API
    try:
        resp = requests.get(f"http://localhost:8001/health", timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            model = data.get("data", {}).get("loaded_model", "unknown")
            lines.append(f"✅ ACE-Step API    : Running (port 8001) | Model: {model}")
        else:
            lines.append(f"❌ ACE-Step API    : Running but unhealthy (HTTP {resp.status_code})")
    except Exception as e:
        lines.append(f"❌ ACE-Step API    : Not running ({e})")
    
    # Backend
    try:
        resp = requests.get(f"{BACKEND_URL}/api/genres", timeout=5)
        if resp.status_code == 200:
            genres = resp.json()
            lines.append(f"✅ FastAPI Backend  : Running (port 8080) | {len(genres)} genres loaded")
        else:
            lines.append(f"❌ FastAPI Backend  : Running but unhealthy (HTTP {resp.status_code})")
    except Exception as e:
        lines.append(f"❌ FastAPI Backend  : Not running ({e})")
    
    # Frontend
    try:
        resp = requests.get("http://localhost:3010", timeout=5)
        if resp.status_code == 200:
            lines.append(f"✅ Next.js Frontend : Running (port 3010)")
        else:
            lines.append(f"❌ Next.js Frontend : Running but unhealthy (HTTP {resp.status_code})")
    except Exception as e:
        lines.append(f"❌ Next.js Frontend : Not running ({e})")
    
    lines.append("")
    
    # ─── Current Job State ──────────────────────────────────────
    state = {}
    if STATE_FILE.exists():
        with open(STATE_FILE) as f:
            state = json.load(f)
    
    lines.append("-" * 60)
    lines.append("📊 AUTOMATION STATE")
    lines.append("-" * 60)
    if state:
        status = state.get("status", "unknown")
        job_id = state.get("last_job_id", "N/A")
        completed = state.get("last_completed_at", "N/A")
        lines.append(f"   Status: {status}")
        lines.append(f"   Last Job: {job_id}")
        lines.append(f"   Last Completed: {completed}")
    else:
        lines.append("   No automation state found")
    lines.append("")
    
    # ─── Active Jobs ────────────────────────────────────────────
    try:
        resp = requests.get(f"{BACKEND_URL}/api/jobs", timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            jobs = data.get("jobs", [])
            
            # Count by status
            counts = {}
            for j in jobs:
                s = j.get("status", "unknown")
                counts[s] = counts.get(s, 0) + 1
            
            lines.append("-" * 60)
            lines.append("📋 JOBS SUMMARY")
            lines.append("-" * 60)
            lines.append(f"   Total: {len(jobs)}")
            for s, c in sorted(counts.items()):
                lines.append(f"   {s:15s}: {c}")
            lines.append("")
            
            # Active jobs
            active = [j for j in jobs if j.get("status") in ("generating_lyrics", "generating_music", "processing", "queued")]
            if active:
                lines.append("🔥 ACTIVE JOBS:")
                for j in active[:5]:
                    lines.append(f"   • {j['job_id']}: {j.get('progress', '')[:50]}")
                lines.append("")
            
            # Recent completed
            completed_jobs = [j for j in jobs if j.get("status") == "completed"]
            if completed_jobs:
                recent = sorted(completed_jobs, key=lambda x: x.get("created_at", ""), reverse=True)[:5]
                lines.append("🎵 RECENT COMPLETED SONGS:")
                for j in recent:
                    r = j.get("result", {})
                    title = r.get("title", "N/A")
                    audio = r.get("audio_file", "N/A")
                    lines.append(f"   • {j['job_id']}: {title} | {audio}")
                lines.append("")
            
            # Recent failures
            failed_jobs = [j for j in jobs if j.get("status") == "failed"]
            if failed_jobs:
                recent_fail = sorted(failed_jobs, key=lambda x: x.get("created_at", ""), reverse=True)[:3]
                lines.append("❌ RECENT FAILURES:")
                for j in recent_fail:
                    lines.append(f"   • {j['job_id']}: {j.get('progress', '')[:60]}")
                lines.append("")
    except Exception as e:
        lines.append(f"❌ Could not fetch jobs: {e}")
        lines.append("")
    
    # ─── History ────────────────────────────────────────────────
    lines.append("-" * 60)
    lines.append("📚 GENERATED SONGS (History)")
    lines.append("-" * 60)
    if HISTORY_FILE.exists():
        with open(HISTORY_FILE) as f:
            history = json.load(f)
        songs = history.get("generated_songs", [])
        lines.append(f"   Total in history: {len(songs)}")
        
        # Category breakdown
        cats = {}
        for s in songs:
            cat = s.get("category", "unknown")
            cats[cat] = cats.get(cat, 0) + 1
        if cats:
            lines.append(f"   By category: {', '.join(f'{k}: {v}' for k, v in sorted(cats.items()))}")
        
        # Latest songs
        if songs:
            latest = sorted(songs, key=lambda x: x.get("completed_at", ""), reverse=True)[:5]
            lines.append("   Latest:")
            for s in latest:
                title = s.get("title", "N/A")
                cat = s.get("category", "N/A")
                completed = s.get("completed_at", "N/A")
                audio = s.get("audio_file", "N/A")
                lines.append(f"     • {title} ({cat}) — {audio}")
    else:
        lines.append("   No history file found")
    lines.append("")
    
    # ─── Concept Pool ───────────────────────────────────────────
    lines.append("-" * 60)
    lines.append("💡 CONCEPT POOL")
    lines.append("-" * 60)
    if CONCEPT_POOL_FILE.exists():
        with open(CONCEPT_POOL_FILE) as f:
            pool = json.load(f)
        categories = [k for k in pool if k not in ("version", "last_used_index")]
        total = 0
        for cat in categories:
            count = len(pool.get(cat, []))
            total += count
            lines.append(f"   {cat:12s}: {count} concepts")
        lines.append(f"   {'TOTAL':12s}: {total} concepts")
    else:
        lines.append("   No concept pool found")
    lines.append("")
    
    # ─── Disk Usage ─────────────────────────────────────────────
    lines.append("-" * 60)
    lines.append("💾 DISK USAGE")
    lines.append("-" * 60)
    output_dir = PROJECT_DIR / "backend" / "output"
    if output_dir.exists():
        total_size = 0
        count = 0
        for item in output_dir.iterdir():
            if item.is_dir():
                for f in item.iterdir():
                    if f.is_file():
                        total_size += f.stat().st_size
                        count += 1
        lines.append(f"   Output directory: {output_dir}")
        lines.append(f"   Files: {count} | Size: {total_size / 1024 / 1024 / 1024:.1f} GB")
    else:
        lines.append("   No output directory found")
    lines.append("")
    
    return "\n".join(lines)


if __name__ == "__main__":
    print(get_status())
