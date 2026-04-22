#!/usr/bin/env bash
# Start Hit Song Factory — Backend only (for server deployment)
set -e

cd "$(dirname "$0")/backend"

# Check .env
if [ ! -f .env ]; then
    echo "ERROR: .env not found. Copy .env.example to .env and configure."
    exit 1
fi

source .venv/bin/activate 2>/dev/null || {
    echo "Setting up venv..."
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
}

echo "Starting Hit Song Factory API on port ${PORT:-8080}..."
exec uvicorn server:app --host "${HOST:-0.0.0.0}" --port "${PORT:-8080}"
