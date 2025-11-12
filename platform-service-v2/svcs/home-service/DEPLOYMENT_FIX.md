# Home Service - Smart Observe Redirect Fix

## Problem
The Smart Observe service card was redirecting to `http://localhost:3001` instead of the correct Kubernetes NodePort URL `http://10.7.254.20:30081`.

## Changes Made

### 1. Backend Changes (`backend/handlers/services.go`)
- Added `URL` field to the `Service` struct
- Modified `ListServices()` to read service URLs from environment variables
- Environment variables with fallbacks to localhost for development:
  - `SMART_OBSERVE_URL` → defaults to `http://localhost:3001`
  - `GRAFANA_URL` → defaults to `http://localhost:3000`
  - `MCP_QUERY_URL` → defaults to `http://localhost:3002`

### 2. Frontend Changes (`frontend/src/pages/ServiceCatalog.js`)
- Changed from hardcoded service list to dynamic fetching from backend API
- Added loading and error states
- Services now use the `url` field from the backend response

### 3. API Changes (`frontend/src/api.js`)
- Fixed endpoint paths to not duplicate `/api/v1` prefix
- `/api/v1/auth/login` → `/auth/login`
- `/api/v1/services` → `/services`

### 4. Kubernetes Configuration (`k8s/home-service.yaml`)
- Added environment variables to ConfigMap:
  ```yaml
  SMART_OBSERVE_URL: "http://10.7.254.20:30081"
  GRAFANA_URL: "http://10.7.254.20:3000"
  MCP_QUERY_URL: "http://10.7.254.20:30082"
  ```
- Added environment variable mappings in Deployment spec

## Deployment Steps

### Option 1: Using the deployment script (from Linux/WSL)
```bash
cd platform-service-v2/svcs/home-service
chmod +x redeploy.sh
./redeploy.sh
```

### Option 2: Manual deployment
```bash
cd platform-service-v2

# 1. Build Docker image
docker build -f svcs/home-service/Dockerfile -t home-service:latest .

# 2. Apply Kubernetes manifests
kubectl apply -f k8s/home-service.yaml

# 3. Restart the deployment
kubectl rollout restart deployment/home-service -n platform-services

# 4. Wait for the rollout to complete
kubectl rollout status deployment/home-service -n platform-services

# 5. Verify the pods are running
kubectl get pods -n platform-services -l app=home-service
```

### Option 3: Quick ConfigMap update only (if code hasn't changed)
```bash
# If you only need to update environment variables
kubectl apply -f k8s/home-service.yaml
kubectl rollout restart deployment/home-service -n platform-services
```

## Verification

1. Access the home service: `http://10.7.254.20:30080/services`
2. Click on "Smart Observe" card
3. Should redirect to: `http://10.7.254.20:30081/?token=<jwt>&user=<username>`

## Service Endpoints

After this fix, the services will redirect to:
- **Smart Observe**: `http://10.7.254.20:30081`
- **Grafana**: `http://10.7.254.20:3000`
- **MCP Query**: `http://10.7.254.20:30082`

## Customization

To change service URLs, edit the ConfigMap in `k8s/home-service.yaml` and reapply:
```bash
kubectl apply -f k8s/home-service.yaml
kubectl rollout restart deployment/home-service -n platform-services
```
