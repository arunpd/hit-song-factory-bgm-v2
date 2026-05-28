# Hit Song Factory - Karpathy Skills Integration  

## Project Overview  
AI-powered music production pipeline: ACE-Step (8001) + FastAPI (8080) + Next.js (3001). Generates studio-quality songs across 10 genres with GPT-4 lyrics and FFmpeg mastering.

## Tech Stack
- **ACE-Step**: Local AI audio generation model 
- **FastAPI**: Python backend for music processing pipeline
- **Next.js**: React frontend with Web Audio API visualization
- **FFmpeg**: Audio mixing, mastering, format conversion  
- **GPT-4**: Lyrics generation and musical arrangement prompting

## Architecture Principles
1. **Modular Pipeline**: Lyrics → Composition → Arrangement → Mastering stages decoupled
2. **Real-time Preview**: Web Audio API for instant playback without full rendering
3. **Genre Specialization**: 10 distinct genres with tailored prompts and mixing profiles
4. **Batch Processing**: Queue system for generating multiple songs concurrently

## Coding Standards  
- Python: Type hints, async I/O for FFmpeg operations
- TypeScript: Strict mode in Next.js frontend
- Audio processing: Always validate input/output formats before processing
- Lyrics generation: Temperature 0.7 max to maintain coherence

## Key Files
- `server.py :8080`: FastAPI music processing backend
- `acestep-api :8001`: Local AI audio model server  
- Next.js app/: React frontend with Web Audio visualization
- `genres/`: Genre-specific prompts and mixing configurations

## Testing Strategy
```bash
# Start ACE-Step (no LLM init for speed)
ACESTEP_INIT_LLM=false uv run acestep-api :8001

# Start FastAPI backend  
python server.py :8080

# Start Next.js frontend
next dev -p 3001

# Test full pipeline
curl http://localhost:8080/generate -H "Content-Type: application/json" \
  -d '{"genre":"hip-hop","prompt":"upbeat motivational track"}' | jq '.status'
```

## Deployment Notes
- ACE-Step requires GPU with CUDA support for real-time generation
- FFmpeg must be installed and in PATH (`brew install ffmpeg` on macOS)
- Audio samples stored at `~/.hit-song-factory/audio_cache/`  
- Next.js frontend accessible at http://localhost:3001
# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
