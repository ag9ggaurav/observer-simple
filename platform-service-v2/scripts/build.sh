#!/bin/bash

set -e

echo "🔨 Building all services..."

# Create bin directory
mkdir -p ../../bin

# Build Home Service
echo "Building home-service..."
cd svcs/home-service
go build -o ../../bin/home-service ./cmd
cd ../..

# Build Smart Observe Service
echo "Building smart-observe-service..."
cd svcs/smart-observe-service
go build -o ../../bin/smart-observe-service ./cmd
cd ../..

# Build MCP Query Service
echo "Building mcp-query-service..."
cd svcs/mcp-query-service
go build -o ../../bin/mcp-query-service ./cmd
cd ../..

echo "✅ Build complete! Binaries in ./bin/"
