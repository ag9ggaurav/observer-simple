# MCP Query Service - Deployment Checklist

## ✅ Pre-Deployment Checklist

### 1. Backend Verification
- [ ] Python 3.11+ installed
- [ ] All dependencies in requirements.txt reviewed
- [ ] OpenAI API key obtained and secured
- [ ] Prometheus URL confirmed (http://prometheus-operated.prometheus.svc.cluster.local:9090)
- [ ] Database path writable (/data/mcp_query.db)
- [ ] JWT secret generated
- [ ] Environment variables configured

### 2. Frontend Verification
- [ ] Node.js 18+ installed
- [ ] npm install completed successfully
- [ ] No build errors
- [ ] All 3 tabs render correctly
- [ ] API client points to correct backend URL
- [ ] Authentication flow works

### 3. Docker Image
- [ ] Dockerfile reviewed (multi-stage build)
- [ ] Frontend build stage successful
- [ ] Backend dependencies installed
- [ ] Port 8082 exposed
- [ ] Health check configured
- [ ] Image size reasonable (<500MB)

### 4. Kubernetes Resources
- [ ] Namespace exists (platform-services)
- [ ] ServiceAccount configured (platform-services-sa)
- [ ] RBAC permissions granted
- [ ] ConfigMap for environment variables
- [ ] Secret for OpenAI API key
- [ ] PersistentVolume for database
- [ ] Service (NodePort 30082)
- [ ] Resource limits defined

---

## 🚀 Deployment Steps

### Step 1: Environment Setup
```bash
# Create namespace if not exists
kubectl create namespace platform-services

# Create secret for OpenAI API key
kubectl create secret generic mcp-secrets \
  --from-literal=openai-api-key=sk-... \
  -n platform-services

# Create ConfigMap for configuration
kubectl create configmap mcp-config \
  --from-literal=prometheus-url=http://prometheus-operated.prometheus.svc.cluster.local:9090 \
  --from-literal=jwt-secret=your-secret-here \
  -n platform-services
```

### Step 2: Build Frontend
```powershell
cd c:\Users\AbhishekGaurav\Development\observe-simple\platform-service-v2\svcs\mcp-query-service\frontend
npm install
npm run build
```

**Verify:** Check `frontend/build/` directory exists with index.html

### Step 3: Build Docker Image
```powershell
cd c:\Users\AbhishekGaurav\Development\observe-simple\platform-service-v2

# Build image
docker build -t mcp-query-service:latest -f svcs/mcp-query-service/Dockerfile .

# Verify image
docker images | grep mcp-query-service

# Save for k8s
docker save mcp-query-service:latest -o mcp-query-service.tar
```

**Verify:** Image size should be 300-500MB

### Step 4: Transfer to K8s Master
```powershell
# From Windows machine
scp mcp-query-service.tar abishek@10.7.254.20:/tmp/
```

### Step 5: Load Image on K8s
```bash
# On k8s master (10.7.254.20)
ssh abishek@10.7.254.20

# Import to containerd
sudo ctr -n k8s.io image import /tmp/mcp-query-service.tar

# Verify
sudo ctr -n k8s.io images list | grep mcp-query-service
```

### Step 6: Update Kubernetes Manifest
```bash
# Edit k8s/mcp-query-service.yaml
cd ~/development/observer-simple/platform-service-v2

# Ensure:
# - Image: mcp-query-service:latest
# - ImagePullPolicy: Never (for local images)
# - Environment variables from ConfigMap/Secret
# - ServiceAccount: platform-services-sa
# - Volume for /data directory
# - Port 8082
```

### Step 7: Apply to Cluster
```bash
kubectl apply -f k8s/mcp-query-service.yaml

# Verify deployment
kubectl get deployment mcp-query-service -n platform-services
kubectl get pods -n platform-services | grep mcp-query

# Check pod is running
kubectl describe pod <pod-name> -n platform-services
```

### Step 8: Verify Service
```bash
# Check service
kubectl get svc mcp-query-service -n platform-services

# Should show NodePort 30082
# Test from master node
curl http://localhost:30082/health

# Expected: {"status": "healthy"}
```

### Step 9: Test Endpoints
```bash
# Health check
curl http://10.7.254.20:30082/health

# Readiness check
curl http://10.7.254.20:30082/ready

# List metrics (requires auth)
curl http://10.7.254.20:30082/api/v1/metrics

# API documentation
curl http://10.7.254.20:30082/docs
```

### Step 10: Verify Logs
```bash
# Stream logs
kubectl logs -f deployment/mcp-query-service -n platform-services

# Check for:
# - "Application startup complete"
# - No error messages
# - Database initialized
# - Connected to Prometheus
```

### Step 11: Test Frontend Access
```bash
# From browser
http://10.7.254.20:30082

# Should redirect to home service login if not authenticated
# After login, navigate to MCP Query tab
```

### Step 12: Full Integration Test
1. **Login** via Home Service (http://10.7.254.20:30080)
2. **Navigate** to MCP Query Service
3. **Test Query Interface:**
   - Enter natural language query
   - Click "Translate & Execute"
   - Verify results display
4. **Test Anomaly Detection:**
   - Select metric (custom_toal_count_total)
   - Choose 1h time range
   - Run Isolation Forest
   - Verify chart displays
5. **Test Alert Manager:**
   - Create test alert
   - Check alert manually
   - View alert details
   - Verify history displays

---

## 🔍 Post-Deployment Verification

### Health Checks
- [ ] Health endpoint returns 200 OK
- [ ] Readiness endpoint returns 200 OK
- [ ] Prometheus connectivity working
- [ ] Database file created at /data/mcp_query.db
- [ ] Frontend static files served correctly

### Functionality Tests
- [ ] Can list metrics from Prometheus
- [ ] Natural language translation works
- [ ] PromQL queries execute successfully
- [ ] Anomaly detection runs without errors
- [ ] Alerts can be created and managed
- [ ] Alert history persists correctly

### Performance Tests
- [ ] Page load time < 3 seconds
- [ ] Query response time < 5 seconds
- [ ] Anomaly detection < 10 seconds (for 1h data)
- [ ] No memory leaks (check pod memory usage)
- [ ] No CPU spikes under normal load

### Security Tests
- [ ] Authentication required for all pages
- [ ] JWT token validated on API calls
- [ ] No sensitive data in logs
- [ ] CORS configured correctly
- [ ] API key not exposed in responses

---

## 🐛 Troubleshooting

### Issue: Pod not starting
**Check:**
```bash
kubectl describe pod <pod-name> -n platform-services
kubectl logs <pod-name> -n platform-services
```

**Common Causes:**
- Image pull error (use `imagePullPolicy: Never` for local images)
- Missing environment variables
- Volume mount issues
- Resource limits too low

### Issue: 502 Bad Gateway
**Check:**
```bash
# Service exists
kubectl get svc mcp-query-service -n platform-services

# Endpoints created
kubectl get endpoints mcp-query-service -n platform-services

# Pod is ready
kubectl get pods -n platform-services
```

**Common Causes:**
- Service selector doesn't match pod labels
- Pod not ready (failed health check)
- Wrong target port in service

### Issue: Cannot connect to Prometheus
**Check:**
```bash
# From pod
kubectl exec -it <pod-name> -n platform-services -- curl http://prometheus-operated.prometheus.svc.cluster.local:9090/api/v1/query?query=up

# Check logs for connection errors
kubectl logs <pod-name> -n platform-services | grep -i prometheus
```

**Fix:**
- Verify Prometheus service name and namespace
- Check network policies
- Ensure Prometheus is running: `kubectl get pods -n prometheus`

### Issue: OpenAI API errors
**Check:**
```bash
# Verify secret exists
kubectl get secret mcp-secrets -n platform-services

# Check if key is valid
kubectl logs <pod-name> -n platform-services | grep -i openai
```

**Fix:**
- Recreate secret with correct API key
- Restart pod: `kubectl rollout restart deployment/mcp-query-service -n platform-services`

### Issue: Database errors
**Check:**
```bash
# Verify volume is mounted
kubectl exec -it <pod-name> -n platform-services -- ls -la /data

# Check permissions
kubectl exec -it <pod-name> -n platform-services -- touch /data/test.txt
```

**Fix:**
- Ensure PVC is bound
- Check volume permissions (should be writable)
- Verify database path in environment variables

### Issue: Frontend 404 errors
**Check:**
```bash
# Verify build exists in image
kubectl exec -it <pod-name> -n platform-services -- ls -la /app/frontend/build

# Check uvicorn is serving static files
kubectl logs <pod-name> -n platform-services | grep "Mounting"
```

**Fix:**
- Rebuild Docker image with frontend build
- Verify Dockerfile COPY command includes frontend/build

---

## 📊 Monitoring

### Metrics to Track
```bash
# Pod resource usage
kubectl top pod -n platform-services | grep mcp-query

# API request latency (from logs)
kubectl logs <pod-name> -n platform-services | grep "GET /api"

# Error rate
kubectl logs <pod-name> -n platform-services | grep ERROR | wc -l
```

### Prometheus Queries
```promql
# Request rate
rate(http_requests_total{service="mcp-query-service"}[5m])

# Error rate
rate(http_requests_total{service="mcp-query-service",status=~"5.."}[5m])

# Response time
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{service="mcp-query-service"}[5m]))
```

### Grafana Dashboard
Create dashboard with panels for:
- Request rate (queries, anomaly detections, alerts)
- Error rate by endpoint
- Response time (p50, p95, p99)
- Active alerts count
- Database size
- Pod resource usage (CPU, memory)

---

## 🔄 Rollback Plan

### If deployment fails:
```bash
# Check deployment history
kubectl rollout history deployment/mcp-query-service -n platform-services

# Rollback to previous version
kubectl rollout undo deployment/mcp-query-service -n platform-services

# Verify rollback
kubectl rollout status deployment/mcp-query-service -n platform-services
```

### If database is corrupted:
```bash
# Stop pod
kubectl scale deployment mcp-query-service --replicas=0 -n platform-services

# Backup current database
kubectl exec -it <pod-name> -n platform-services -- cp /data/mcp_query.db /data/mcp_query.db.backup

# Delete database (will be recreated on startup)
kubectl exec -it <pod-name> -n platform-services -- rm /data/mcp_query.db

# Start pod
kubectl scale deployment mcp-query-service --replicas=1 -n platform-services
```

---

## ✅ Deployment Complete Checklist

### Infrastructure
- [ ] Pod running and ready (1/1)
- [ ] Service accessible via NodePort 30082
- [ ] Logs show no errors
- [ ] Database file created successfully
- [ ] Prometheus connection established

### Functionality
- [ ] Frontend loads correctly
- [ ] All 3 tabs accessible
- [ ] Authentication working
- [ ] Query interface functional
- [ ] Anomaly detection running
- [ ] Alert management working

### Integration
- [ ] Accessible from Home Service
- [ ] Token authentication working
- [ ] API endpoints responding
- [ ] Data persisting correctly
- [ ] Metrics flowing to Grafana

### Documentation
- [ ] README.md updated with deployment info
- [ ] QUICKSTART_FRONTEND.md accessible
- [ ] API documentation available at /docs
- [ ] Team notified of new service

---

## 🎉 Post-Deployment

### Announce to Team
```
🚀 MCP Query Service Deployed!

📍 URL: http://10.7.254.20:30082
📖 Docs: http://10.7.254.20:30082/docs
🔑 Access: Login via Home Service first

Features:
• 🔍 Natural Language Query (GPT-4 powered)
• 📊 Anomaly Detection (ML algorithms)
• 🚨 Alert Management (with history)

Quick Start: See QUICKSTART_FRONTEND.md
```

### Monitor First Week
- Daily health checks
- Review logs for errors
- Monitor resource usage
- Gather user feedback
- Track API usage patterns

### Iterate
- Add missing features based on feedback
- Optimize slow queries
- Improve error messages
- Enhance documentation
- Add more example queries

---

**Deployment Status: ✅ READY**

Follow this checklist step-by-step for a successful deployment! 🚀
