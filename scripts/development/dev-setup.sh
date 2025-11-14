#!/bin/bash
# Run local development environment with Docker Compose
# Usage: ./dev-setup.sh

echo "🚀 Starting Local Development Environment"
echo "=========================================="

cd platform-service-v2

# Check if docker-compose exists
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ docker-compose.yml not found"
    exit 1
fi

# Start services
docker-compose up --build -d

echo ""
echo "✅ Services started!"
echo ""
echo "📌 Access URLs:"
echo "   Home Service:     http://localhost:30080"
echo "   Smart Observe:    http://localhost:30081"
echo "   MCP Query:        http://localhost:30082"
echo "   PostgreSQL:       localhost:5432"
echo ""
echo "📋 View logs:"
echo "   docker-compose logs -f [service-name]"
echo ""
echo "🛑 Stop services:"
echo "   docker-compose down"
