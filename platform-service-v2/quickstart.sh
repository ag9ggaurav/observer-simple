#!/bin/bash

# Quick Start Script for Platform Service v2
# This script helps you get started with the microservices architecture

set -e

echo "🚀 Platform Service v2 - Quick Start"
echo "===================================="
echo ""

# Check if we're in the right directory
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ Error: Please run this script from platform-service-v2 directory"
    exit 1
fi

echo "📋 Current Status:"
echo "  ✅ Directory structure created"
echo "  ✅ Go modules initialized"
echo "  ✅ Dependencies installed"
echo "  ✅ Dockerfiles created"
echo ""

echo "🔍 Next Steps Required:"
echo ""
echo "1️⃣  Update Import Paths"
echo "   Run this to see files needing updates:"
echo "   grep -r '\"main' svcs/*/internal/"
echo ""

echo "2️⃣  Copy Frontend Code"
echo "   - Home service: ServiceCatalog + Login"
echo "   - Smart Observe: Metrics management pages"
echo "   - MCP Query: AI query interface"
echo ""

echo "3️⃣  Build Services"
echo "   make build"
echo ""

echo "4️⃣  Run Locally"
echo "   docker-compose up"
echo ""

echo "📚 Useful Commands:"
echo "  make help              - Show all available commands"
echo "  make build-home        - Build home service only"
echo "  make build-smart       - Build smart-observe service only"
echo "  make build-mcp         - Build mcp-query service only"
echo "  make docker-build      - Build Docker images"
echo "  make test              - Run tests"
echo "  make clean             - Clean build artifacts"
echo ""

echo "🔧 Development Workflow:"
echo "  1. Make changes to a service"
echo "  2. Run 'make build-<service>'"
echo "  3. Test with 'docker-compose up <service>'"
echo "  4. Check health: 'curl http://localhost:<port>/health'"
echo ""

echo "🌐 Service Ports:"
echo "  Home Service:         http://localhost:8080"
echo "  Smart Observe:        http://localhost:8081"
echo "  MCP Query:            http://localhost:8082"
echo ""

echo "📖 Documentation:"
echo "  README.md              - Main documentation"
echo "  docs/architecture.md   - Architecture details"
echo "  docs/MIGRATION.md      - Migration guide"
echo "  SETUP_COMPLETE.md      - Setup summary"
echo ""

echo "✨ What to do NOW:"
echo ""
echo "Option A - Build and Run (quick test):"
echo "  1. Update import paths in Go files"
echo "  2. Run: make build"
echo "  3. Run: docker-compose up"
echo ""

echo "Option B - Development Mode (recommended):"
echo "  1. Update import paths in Go files"
echo "  2. Copy frontend code to services"
echo "  3. Test each service individually"
echo "  4. Integrate frontend routing"
echo ""

read -p "Would you like to see files that need import updates? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo ""
    echo "Files with old import paths:"
    grep -r '"main' svcs/*/internal/ 2>/dev/null || echo "No old imports found!"
fi

echo ""
echo "✅ You're all set! Choose your next step from above."
