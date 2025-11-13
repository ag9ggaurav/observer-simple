#!/bin/bash
# Quick test script for MCP Query Service backend

echo "🚀 Testing MCP Query Service Backend"

# Set environment variables
export PROMETHEUS_URL="${PROMETHEUS_URL:-http://10.7.254.20:30090}"
export OPENAI_API_KEY="${OPENAI_API_KEY:-sk-test}"
export DATABASE_URL="sqlite:///./test_mcp.db"

cd "$(dirname "$0")"

echo "📦 Installing dependencies..."
pip install -q -r requirements.txt

echo "🗄️  Creating test database..."
python -c "from backend.models.database import init_db; init_db()"

echo "✅ Starting server on http://localhost:8082"
echo "📝 API docs available at: http://localhost:8082/docs"
echo ""

python -m uvicorn backend.main:app --host 0.0.0.0 --port 8082 --reload
