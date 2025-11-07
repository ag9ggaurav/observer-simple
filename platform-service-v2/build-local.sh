#!/bin/bash

# Alternative deployment approach for network-restricted environments
# This script builds binaries locally and creates simpler Docker images

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}======================================${NC}"
echo -e "${GREEN}Platform Services - Local Build${NC}"
echo -e "${GREEN}======================================${NC}"

# Check if in correct directory
if [ ! -d "svcs" ]; then
    echo -e "${RED}Error: Must be run from platform-service-v2 directory${NC}"
    exit 1
fi

echo -e "\n${YELLOW}Note: This script builds binaries locally instead of in Docker${NC}"
echo -e "${YELLOW}Requirements: Go 1.21+, Node 18+${NC}\n"

# Build home-service
echo -e "${YELLOW}Building home-service...${NC}"
cd svcs/home-service

# Build backend locally
echo "  - Building backend..."
cd backend
CGO_ENABLED=0 GOOS=linux GOARCH=arm64 go build -o ../../bin/home-service .
cd ..

# Build frontend
echo "  - Building frontend..."
cd frontend
npm install --legacy-peer-deps 2>/dev/null || echo "Using existing node_modules"
npm run build
cd ../..

echo -e "${GREEN}✓ home-service built${NC}"

# Build smart-observe-service
echo -e "${YELLOW}Building smart-observe-service...${NC}"
cd svcs/smart-observe-service

# Build backend locally
echo "  - Building backend..."
cd backend
CGO_ENABLED=1 GOOS=linux GOARCH=arm64 go build -o ../../bin/smart-observe-service .
cd ..

# Build frontend
echo "  - Building frontend..."
cd frontend
npm install --legacy-peer-deps 2>/dev/null || echo "Using existing node_modules"
npm run build
cd ../..

echo -e "${GREEN}✓ smart-observe-service built${NC}"

# Build mcp-query-service
echo -e "${YELLOW}Building mcp-query-service...${NC}"
cd svcs/mcp-query-service

# Build backend locally
echo "  - Building backend..."
cd backend
CGO_ENABLED=1 GOOS=linux GOARCH=arm64 go build -o ../../bin/mcp-query-service .
cd ..

# Build frontend
echo "  - Building frontend..."
cd frontend
npm install --legacy-peer-deps 2>/dev/null || echo "Using existing node_modules"
npm run build
cd ../..

echo -e "${GREEN}✓ mcp-query-service built${NC}"

echo -e "\n${GREEN}======================================${NC}"
echo -e "${GREEN}Build Complete!${NC}"
echo -e "${GREEN}======================================${NC}"
echo -e "${YELLOW}Binaries created in bin/:${NC}"
ls -lh bin/

echo -e "\n${YELLOW}Next step: Create simple Docker images${NC}"
echo -e "Run: ${GREEN}./deploy-k8s-simple.sh${NC}"
