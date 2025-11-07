#!/bin/bash

# Build and Deploy Platform Services to Kubernetes
# This script builds Docker images locally and deploys them to a local Kubernetes cluster

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}======================================${NC}"
echo -e "${GREEN}Platform Services K8s Deployment${NC}"
echo -e "${GREEN}======================================${NC}"

# Check if we're in the right directory
if [ ! -d "svcs" ]; then
    echo -e "${RED}Error: Must be run from platform-service-v2 directory${NC}"
    exit 1
fi

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo -e "${RED}Error: kubectl not found. Please install kubectl first.${NC}"
    exit 1
fi

# Check if docker is available
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: docker not found. Please install Docker first.${NC}"
    exit 1
fi

# Function to build Docker image
build_image() {
    local service=$1
    local context=$2
    
    echo -e "${YELLOW}Building ${service} (backend + frontend)...${NC}"
    
    if [ -f "svcs/${service}/Dockerfile" ]; then
        docker build -t ${service}:latest -f svcs/${service}/Dockerfile ${context}
        echo -e "${GREEN}✓ ${service} image built (includes React frontend + Go backend)${NC}"
    else
        echo -e "${RED}✗ Dockerfile not found for ${service}${NC}"
        return 1
    fi
}

# Step 1: Build Docker images
echo -e "\n${YELLOW}Step 1: Building Docker images...${NC}"

build_image "home-service" "."
build_image "smart-observe-service" "."
build_image "mcp-query-service" "."

# Step 2: Create namespace
echo -e "\n${YELLOW}Step 2: Creating namespace...${NC}"
kubectl apply -f k8s/namespace.yaml
echo -e "${GREEN}✓ Namespace created${NC}"

# Step 3: Deploy services
echo -e "\n${YELLOW}Step 3: Deploying services...${NC}"

kubectl apply -f k8s/home-service.yaml
echo -e "${GREEN}✓ home-service deployed${NC}"

kubectl apply -f k8s/smart-observe-service.yaml
echo -e "${GREEN}✓ smart-observe-service deployed${NC}"

kubectl apply -f k8s/mcp-query-service.yaml
echo -e "${GREEN}✓ mcp-query-service deployed${NC}"

# Step 4: Wait for deployments to be ready
echo -e "\n${YELLOW}Step 4: Waiting for deployments to be ready...${NC}"

kubectl wait --for=condition=available --timeout=120s \
    deployment/home-service \
    deployment/smart-observe-service \
    deployment/mcp-query-service \
    -n platform-services

echo -e "${GREEN}✓ All deployments are ready${NC}"

# Step 5: Display status
echo -e "\n${YELLOW}Step 5: Deployment Status${NC}"
echo -e "${YELLOW}=========================${NC}"

kubectl get pods -n platform-services
echo ""
kubectl get services -n platform-services

# Display access information
echo -e "\n${GREEN}======================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}======================================${NC}"
echo -e "${YELLOW}Services (Frontend + Backend) are accessible at:${NC}"
echo -e "  • Home Service:          http://localhost:30080  (Login + Service Catalog)"
echo -e "  • Smart Observe Service: http://localhost:30081  (Metrics Dashboard + APIs)"
echo -e "  • MCP Query Service:     http://localhost:30082  (Query Interface + APIs)"
echo ""
echo -e "${YELLOW}Each service includes:${NC}"
echo -e "  ✓ React frontend (production build)"
echo -e "  ✓ Go backend API (serving at /api/v1/*)"
echo -e "  ✓ Health checks at /health"
echo ""
echo -e "${YELLOW}Useful commands:${NC}"
echo -e "  • View logs:    kubectl logs -f deployment/<service-name> -n platform-services"
echo -e "  • View pods:    kubectl get pods -n platform-services"
echo -e "  • Describe pod: kubectl describe pod <pod-name> -n platform-services"
echo -e "  • Delete all:   kubectl delete namespace platform-services"
echo ""
