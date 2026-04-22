#!/usr/bin/env bash
# Hit Song Factory — Frontend launcher
set -e

# Ensure PATH for launchd
export PATH="/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$SCRIPT_DIR/frontend"

echo "Starting Hit Song Factory Frontend on port 3010..."
exec /usr/local/bin/npx next dev -p 3010
