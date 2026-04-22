#!/usr/bin/env bash
# Hit Song Factory — Backend launcher
set -e

# Ensure homebrew tools (ffmpeg, etc.) are in PATH
export PATH="/opt/homebrew/bin:/opt/homebrew/sbin:$PATH"

SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SCRIPT_DIR/backend"

echo "Starting Hit Song Factory Backend on port 8080..."
exec .venv/bin/python server.py
