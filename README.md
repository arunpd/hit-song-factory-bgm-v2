# 🎵 Hit Song Factory

AI-powered automated song generation pipeline for Hindi Bollywood, Marathi, and Remix genres.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│  Next.js     │────▶│  FastAPI     │────▶│  ACE-Step    │
│  Frontend    │◀────│  Backend     │◀────│  API         │
│  (3010)      │     │  (8080)      │     │  (8001)      │
└─────────────┘     └──────────────┘     └──────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │  Automation  │
                    │  Pipeline    │
                    │  (cron/daemon)│
                    └──────────────┘
```

## Services

| Service | Port | Status |
|---------|------|--------|
| ACE-Step API | 8001 | ✅ |
| FastAPI Backend | 8080 | ✅ |
| Next.js Frontend | 3010 | ✅ |

## Quick Start

```bash
# Start all services
./scripts/start-all.sh

# Stop all services
./scripts/stop-all.sh

# Run automation pipeline (single cycle)
python3 scripts/automation_pipeline.py

# Run automation continuously
python3 scripts/automation_pipeline.py --daemon

# Check status
python3 scripts/status.py
```

## macOS launchd Daemons

All services are managed via launchd for persistence across reboots:

- `ai.hit-song-factory.acestep.plist` — ACE-Step API
- `ai.hit-song-factory.backend.plist` — FastAPI Backend
- `ai.hit-song-factory.frontend.plist` — Next.js Frontend
- `ai.hit-song-factory.automation.plist` — Automation Pipeline (daemon mode)

Load/Unload:
```bash
# Load all
launchctl load ~/Library/LaunchAgents/ai.hit-song-factory.*.plist

# Unload all
launchctl unload ~/Library/LaunchAgents/ai.hit-song-factory.*.plist
```

## Automation Pipeline

The automation pipeline runs continuous song generation cycles:

- **Concept Pool**: Rotates through Hindi Bollywood, Marathi, and Remix concepts
- **Deduplication**: Skips recently used concepts (last 50 entries)
- **Dynamic Timeout**: Scales with song duration (max 15 min)
- **YouTube Metadata**: Auto-generates titles, descriptions, and tags
- **History Tracking**: Maintains a log of all generated songs
- **Poll Interval**: 30 seconds (reduces log noise)
- **Default Duration**: 180 seconds (faster cycles)

## Concept Pool

Located at `scripts/concept_pool.json`:

- **bollywood** (15 concepts): Romantic, dance, devotional, storytelling
- **marathi** (12 concepts): Folk, pop, devotional, romantic, dance, rap
- **remix** (8 concepts): Classic Bollywood + modern electronic fusion

Each concept includes: genre, voice, mood, BPM, and duration.

## Output Structure

```
output/
  <job_id>/
    final.mp3       # Mastered audio
    raw_output.wav  # Raw generation output
    mastered.wav    # Intermediate mastered WAV
    lyrics.json     # Structured lyrics
    lyrics.txt      # Plain text lyrics
```

## Generated Songs History

Located at `scripts/history_tracker.json`. Each entry includes:
- Job ID, title, genre, voice
- Audio/lyrics file paths
- YouTube metadata (title, description, tags)
- BPM, key, duration
- Category (bollywood/marathi/remix)

## Monitoring

```bash
# Full status dashboard
python3 scripts/status.py

# Check automation logs
tail -f logs/automation.log

# Check backend logs
tail -f logs/backend.log

# Check ACE-Step logs
tail -f logs/acestep.log
```

## Troubleshooting

### Backend shows only 1 genre
Restart the backend:
```bash
./scripts/stop-all.sh && ./scripts/start-all.sh
```

### Automation not running
Check launchd status:
```bash
launchctl list | grep hit-song
```

Reload if needed:
```bash
launchctl unload ~/Library/LaunchAgents/ai.hit-song-factory.automation.plist
launchctl load ~/Library/LaunchAgents/ai.hit-song-factory.automation.plist
```

### Job fails with "ffmpeg not found"
Install ffmpeg:
```bash
brew install ffmpeg
```

### Disk space concerns
Output directory is ~0.7 GB. Clean old generations:
```bash
# Remove songs older than 7 days
find backend/output -mindepth 1 -maxdepth 1 -type d -mtime +7 -exec rm -rf {} +
```

## API Endpoints

- `GET /api/genres` — List all genre presets
- `GET /api/voices` — List all voice options
- `POST /api/generate` — Start song generation
- `GET /api/jobs` — List all jobs
- `GET /api/jobs/<id>` — Get job status/result

## File Locations

| Component | Path |
|-----------|------|
| Backend | `backend/server.py` |
| Genre Engine | `backend/core/genre_engine.py` |
| Frontend | `frontend/` |
| Concept Pool | `scripts/concept_pool.json` |
| History | `scripts/history_tracker.json` |
| Automation | `scripts/automation_pipeline.py` |
| Status | `scripts/status.py` |
| Launchd Plists | `~/Library/LaunchAgents/ai.hit-song-factory.*.plist` |
| Logs | `logs/` |
| Output | `backend/output/` |
