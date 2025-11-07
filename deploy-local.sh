#!/bin/bash

# Local Deployment for Rancher Desktop (K3s)
# This script builds images locally and deploys without a registry

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Local Development Deployment (Rancher Desktop)   ║${NC}"
echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo ""

NAMESPACE="custom-metrics"
HELM_RELEASE="custom-metrics-infra"
VERSION="dev-$(date +%s)"

# Step 1: Build images with Rancher Desktop's docker
echo -e "${GREEN}[1/4] Building Docker Images Locally...${NC}"

# Build backend
echo "Building backend..."
cd platform-service/backend
docker build -t platform-api:${VERSION} -t platform-api:latest .
echo -e "${GREEN}✓ Backend built${NC}"

# Build frontend  
echo "Building frontend..."
cd ../frontend
docker build -t platform-ui:${VERSION} -t platform-ui:latest .
echo -e "${GREEN}✓ Frontend built${NC}"

cd ../..
echo ""

# Step 2: Import images to k3s (Rancher Desktop)
echo -e "${GREEN}[2/4] Importing Images to K3s...${NC}"
# Rancher Desktop with k3s automatically has access to local docker images
echo -e "${GREEN}✓ Images available to k3s${NC}"
echo ""

# Step 3: Create namespace
echo -e "${GREEN}[3/4] Setting up Namespace...${NC}"
kubectl get namespace $NAMESPACE >/dev/null 2>&1 || kubectl create namespace $NAMESPACE
echo -e "${GREEN}✓ Namespace ready${NC}"
echo ""

# Step 4: Deploy with Helm
echo -e "${GREEN}[4/4] Deploying with Helm...${NC}"

# Create values override for local deployment
cat > /tmp/local-values.yaml <<EOF
platformAPI:
  image:
    repository: platform-api
    tag: latest
    pullPolicy: Never  # Don't try to pull, use local image
  
platformUI:
  image:
    repository: platform-ui
    tag: latest
    pullPolicy: Never  # Don't try to pull, use local image

# Use smaller resources for local dev
otelAgent:
  resources:
    limits:
      cpu: 100m
      memory: 256Mi
    requests:
      cpu: 50m
      memory: 128Mi

otelGateway:
  replicas: 1
  resources:
    limits:
      cpu: 200m
      memory: 512Mi
    requests:
      cpu: 100m
      memory: 256Mi

prometheus:
  resources:
    limits:
      cpu: 200m
      memory: 1Gi
    requests:
      cpu: 100m
      memory: 512Mi
  storage:
    size: 10Gi

grafana:
  persistence:
    enabled: true
    size: 5Gi

# Disable HPA for local dev
hpa:
  otelGateway:
    enabled: false
  platformApi:
    enabled: false

# Use NodePort for easier access
services:
  grafana:
    type: NodePort
EOF

if helm list -n $NAMESPACE | grep -q $HELM_RELEASE; then
  echo -e "${YELLOW}Upgrading existing release...${NC}"
  helm upgrade $HELM_RELEASE ./helm \
    --namespace $NAMESPACE \
    -f /tmp/local-values.yaml \
    --wait \
    --timeout 5m
else
  echo -e "${YELLOW}Installing new release...${NC}"
  helm install $HELM_RELEASE ./helm \
    --namespace $NAMESPACE \
    -f /tmp/local-values.yaml \
    --create-namespace \
    --wait \
    --timeout 5m
fi

echo -e "${GREEN}✓ Deployment complete${NC}"
echo ""

# Display status
echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Deployment Status                                ║${NC}"
echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo ""

echo -e "${YELLOW}Pods:${NC}"
kubectl get pods -n $NAMESPACE
echo ""

echo -e "${YELLOW}Services:${NC}"
kubectl get svc -n $NAMESPACE
echo ""

echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Access Your Services                             ║${NC}"
echo -e "${GREEN}╔════════════════════════════════════════════════════╗${NC}"
echo ""

# Get NodePorts
GRAFANA_NODEPORT=$(kubectl get svc -n $NAMESPACE ${HELM_RELEASE}-grafana -o jsonpath='{.spec.ports[0].nodePort}' 2>/dev/null || echo "N/A")

echo -e "${YELLOW}Port Forwarding Commands:${NC}"
echo ""
echo "  # Grafana Dashboard"
echo "  kubectl port-forward -n $NAMESPACE svc/${HELM_RELEASE}-grafana 3000:80"
echo "  → http://localhost:3000 (admin/admin123)"
echo ""
echo "  # Platform UI"
echo "  kubectl port-forward -n $NAMESPACE svc/${HELM_RELEASE}-platform-ui 8081:80"
echo "  → http://localhost:8081"
echo ""
echo "  # Platform API"
echo "  kubectl port-forward -n $NAMESPACE svc/${HELM_RELEASE}-platform-api 8080:8080"
echo "  → http://localhost:8080"
echo ""
echo "  # Prometheus"
echo "  kubectl port-forward -n $NAMESPACE svc/${HELM_RELEASE}-prometheus 9090:9090"
echo "  → http://localhost:9090"
echo ""

echo -e "${YELLOW}Monitoring Commands:${NC}"
echo ""
echo "  # Watch pods"
echo "  kubectl get pods -n $NAMESPACE -w"
echo ""
echo "  # View API logs"
echo "  kubectl logs -n $NAMESPACE -l app=platform-api -f"
echo ""
echo "  # View OTel Gateway logs"
echo "  kubectl logs -n $NAMESPACE -l app=otel-gateway -f"
echo ""
echo "  # View all logs"
echo "  kubectl logs -n $NAMESPACE --all-containers=true -f"
echo ""

echo -e "${YELLOW}Cleanup Command:${NC}"
echo "  helm uninstall $HELM_RELEASE -n $NAMESPACE"
echo ""
