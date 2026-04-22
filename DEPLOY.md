# Hit Song Factory — Deploy to Vercel

## Architecture for Production

For Vercel/Cloudflare deployment, the architecture separates:

```
┌─────────────────────────────────────────┐
│  Vercel (Frontend + API Routes)         │
│  ┌──────────┐  ┌─────────────────────┐  │
│  │ Next.js  │  │ API Routes (proxy)  │  │
│  │ UI       │  │ /api/* -> backend   │  │
│  └──────────┘  └─────────────────────┘  │
└─────────────┬───────────────────────────┘
              │ HTTPS
┌─────────────▼───────────────────────────┐
│  Cloud Server (Backend + ACE-Step)      │
│  ┌──────────┐  ┌─────────────────────┐  │
│  │ FastAPI  │  │ ACE-Step API        │  │
│  │ :8080    │  │ :8001               │  │
│  └──────────┘  └─────────────────────┘  │
│  GPU Required (NVIDIA 8GB+ or Apple M)  │
└─────────────────────────────────────────┘
```

## Option 1: Vercel + Cloud GPU

### Frontend on Vercel
```bash
cd frontend
vercel --prod
```

Set environment variables in Vercel dashboard:
- `BACKEND_URL` = `https://your-cloud-server.com`

### Backend on Cloud GPU (RunPod, Lambda, etc.)
```bash
# On the GPU server
git clone your-repo
cd hit-song-factory/backend
pip install -r requirements.txt
cp .env.example .env  # Configure keys

# Install ACE-Step
pip install acestep
acestep-api --port 8001 &

# Start backend
uvicorn server:app --host 0.0.0.0 --port 8080
```

## Option 2: Single Server (Railway, Render, Fly.io)

```bash
# Uses Docker — see Dockerfile below
railway up
```

## Option 3: Cloudflare Pages + Workers

For Cloudflare, convert the FastAPI backend to Cloudflare Workers
using the Python Workers beta, or proxy to a separate backend.

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_KEY` | OpenAI API key for lyrics | Yes |
| `OPENAI_MODEL` | Model to use (default: gpt-4o) | No |
| `ACESTEP_API_URL` | ACE-Step API URL | Yes |
| `LOCAL_LLM_URL` | Local LLM fallback URL | No |
| `TARGET_LUFS` | Loudness target (default: -14.0) | No |

## Docker Deployment

```dockerfile
# See Dockerfile in project root
FROM python:3.11-slim
# ... backend setup
```
