#!/bin/bash

# Deployment script for Custom Metrics Infrastructure
# This script builds Docker images and deploys the Helm chart

set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Custom Metrics Infrastructure Deployment        ║${NC}"
echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo ""

# Configuration
REGISTRY="${DOCKER_REGISTRY:-localhost:5000}"
NAMESPACE="custom-metrics"
HELM_RELEASE="custom-metrics-infra"
VERSION="${VERSION:-latest}"

echo -e "${YELLOW}Configuration:${NC}"
echo "  Registry: $REGISTRY"
echo "  Namespace: $NAMESPACE"
echo "  Release: $HELM_RELEASE"
echo "  Version: $VERSION"
echo ""

# Step 1: Build Backend Image
echo -e "${GREEN}[1/5] Building Backend Docker Image...${NC}"
cd platform-service/backend
docker build -t ${REGISTRY}/platform-api:${VERSION} .
echo -e "${GREEN}✓ Backend image built successfully${NC}"
echo ""

# Step 2: Build Frontend Image
echo -e "${GREEN}[2/5] Building Frontend Docker Image...${NC}"
cd ../frontend
docker build -t ${REGISTRY}/platform-ui:${VERSION} .
echo -e "${GREEN}✓ Frontend image built successfully${NC}"
echo ""

# Go back to root
cd ../..

# Step 3: Push images (if using remote registry)
if [[ "$REGISTRY" != "localhost:5000" && "$REGISTRY" != "local" ]]; then
  echo -e "${GREEN}[3/5] Pushing Docker Images to Registry...${NC}"
  docker push ${REGISTRY}/platform-api:${VERSION}
  docker push ${REGISTRY}/platform-ui:${VERSION}
  echo -e "${GREEN}✓ Images pushed successfully${NC}"
else
  echo -e "${YELLOW}[3/5] Skipping push (using local registry)${NC}"
fi
echo ""

# Step 4: Create namespace if it doesn't exist
echo -e "${GREEN}[4/5] Creating Kubernetes Namespace...${NC}"
kubectl get namespace $NAMESPACE >/dev/null 2>&1 || kubectl create namespace $NAMESPACE
echo -e "${GREEN}✓ Namespace ready${NC}"
echo ""

# Step 5: Deploy Helm Chart
echo -e "${GREEN}[5/5] Deploying Helm Chart...${NC}"

# Check if release exists
if helm list -n $NAMESPACE | grep -q $HELM_RELEASE; then
  echo -e "${YELLOW}Release exists, upgrading...${NC}"
  helm upgrade $HELM_RELEASE ./helm \
    --namespace $NAMESPACE \
    --set platformAPI.image.repository=${REGISTRY}/platform-api \
    --set platformAPI.image.tag=${VERSION} \
    --set platformUI.image.repository=${REGISTRY}/platform-ui \
    --set platformUI.image.tag=${VERSION} \
    --wait \
    --timeout 5m
  echo -e "${GREEN}✓ Helm release upgraded successfully${NC}"
else
  echo -e "${YELLOW}Installing new release...${NC}"
  helm install $HELM_RELEASE ./helm \
    --namespace $NAMESPACE \
    --set platformAPI.image.repository=${REGISTRY}/platform-api \
    --set platformAPI.image.tag=${VERSION} \
    --set platformUI.image.repository=${REGISTRY}/platform-ui \
    --set platformUI.image.tag=${VERSION} \
    --create-namespace \
    --wait \
    --timeout 5m
  echo -e "${GREEN}✓ Helm release installed successfully${NC}"
fi
echo ""

# Display deployment status
echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Deployment Complete!                             ║${NC}"
echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo ""

echo -e "${YELLOW}Checking Pod Status...${NC}"
kubectl get pods -n $NAMESPACE
echo ""

echo -e "${YELLOW}Checking Services...${NC}"
kubectl get svc -n $NAMESPACE
echo ""

echo -e "${GREEN}Next Steps:${NC}"
echo "  1. Wait for all pods to be Running:"
echo "     kubectl get pods -n $NAMESPACE -w"
echo ""
echo "  2. Access Grafana Dashboard:"
echo "     kubectl port-forward -n $NAMESPACE svc/${HELM_RELEASE}-grafana 3000:80"
echo "     URL: http://localhost:3000 (admin/admin123)"
echo ""
echo "  3. Access Platform UI:"
echo "     kubectl port-forward -n $NAMESPACE svc/${HELM_RELEASE}-platform-ui 8081:80"
echo "     URL: http://localhost:8081"
echo ""
echo "  4. Access Platform API:"
echo "     kubectl port-forward -n $NAMESPACE svc/${HELM_RELEASE}-platform-api 8080:8080"
echo "     URL: http://localhost:8080"
echo ""
echo "  5. View logs:"
echo "     kubectl logs -n $NAMESPACE -l app=platform-api -f"
echo "     kubectl logs -n $NAMESPACE -l app=otel-gateway -f"
echo ""
