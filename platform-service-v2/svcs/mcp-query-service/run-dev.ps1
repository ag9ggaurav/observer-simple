# Quick test script for MCP Query Service backend (Windows)

Write-Host "🚀 Testing MCP Query Service Backend" -ForegroundColor Green

# Set environment variables
$env:PROMETHEUS_URL = if ($env:PROMETHEUS_URL) { $env:PROMETHEUS_URL } else { "http://10.7.254.20:30090" }
$env:OPENAI_API_KEY = if ($env:OPENAI_API_KEY) { $env:OPENAI_API_KEY } else { "sk-test" }
$env:DATABASE_URL = "sqlite:///./test_mcp.db"

Set-Location $PSScriptRoot

Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
pip install -q -r requirements.txt

Write-Host "🗄️  Creating test database..." -ForegroundColor Yellow
python -c "from backend.models.database import init_db; init_db()"

Write-Host "✅ Starting server on http://localhost:8082" -ForegroundColor Green
Write-Host "📝 API docs available at: http://localhost:8082/docs" -ForegroundColor Cyan
Write-Host ""

python -m uvicorn backend.main:app --host 0.0.0.0 --port 8082 --reload
