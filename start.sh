#!/bin/bash
# Hit Song Factory — Start All Services
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
ACESTEP_DIR="$HOME/Library/Application Support/acestep-app/downloads/ACE-Step-1.5"

echo "🏭 Hit Song Factory — Starting up..."
echo ""

# 1. Start ACE-Step API if not running
if ! curl -s http://127.0.0.1:8001/health >/dev/null 2>&1; then
    echo "🎵 Starting ACE-Step API server..."
    cd "$ACESTEP_DIR"
    ./start_api_server_macos.sh &
    ACESTEP_PID=$!
    echo "   PID: $ACESTEP_PID"
    # Wait for it to be ready
    for i in $(seq 1 30); do
        if curl -s http://127.0.0.1:8001/health >/dev/null 2>&1; then
            echo "   ✅ ACE-Step API ready"
            break
        fi
        sleep 2
    done
else
    echo "🎵 ACE-Step API already running"
fi

# 2. Start Backend
echo ""
echo "🔧 Starting backend on http://localhost:8080..."
cd "$BACKEND_DIR"
source .venv/bin/activate
python server.py &
BACKEND_PID=$!
echo "   PID: $BACKEND_PID"
sleep 2

# 3. Start Frontend
echo ""
echo "🌐 Starting frontend on http://localhost:3010..."
cd "$FRONTEND_DIR"
npx next dev -p 3010 &
FRONTEND_PID=$!
echo "   PID: $FRONTEND_PID"

echo ""
echo "========================================="
echo "  🏭 Hit Song Factory is running!"
echo "  🌐 UI:        http://localhost:3010"
echo "  🔧 API:       http://localhost:8080"
echo "  🎵 ACE-Step:  http://127.0.0.1:8001"
echo "========================================="
echo ""
echo "Press Ctrl+C to stop all services"

# Trap to clean up all processes
trap "echo 'Shutting down...'; kill $FRONTEND_PID $BACKEND_PID ${ACESTEP_PID:-} 2>/dev/null; exit" INT TERM

wait
