#!/bin/bash

# Cleanup script for Platform Services on Kubernetes

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}Cleaning up Platform Services...${NC}"

# Delete namespace (this will delete all resources in it)
kubectl delete namespace platform-services --ignore-not-found=true

echo -e "${GREEN}✓ Cleanup complete${NC}"
echo -e "${YELLOW}Note: Docker images are still present. To remove them:${NC}"
echo -e "  docker rmi home-service:latest"
echo -e "  docker rmi smart-observe-service:latest"
echo -e "  docker rmi mcp-query-service:latest"
