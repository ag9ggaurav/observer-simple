# Kubernetes Deployment - Quick Reference

## Deployment Commands

```bash
# Deploy everything
cd platform-service-v2
./deploy-k8s.sh

# Cleanup everything
./cleanup-k8s.sh
```

## Service Endpoints

After deployment, access services at:

| Service | Backend Port | NodePort | URL |
|---------|-------------|----------|-----|
| home-service | 8080 | 30080 | http://localhost:30080 |
| smart-observe-service | 8081 | 30081 | http://localhost:30081 |
| mcp-query-service | 8082 | 30082 | http://localhost:30082 |

## Useful Commands

### Check Status
```bash
# All resources
kubectl get all -n platform-services

# Pods
kubectl get pods -n platform-services

# Services
kubectl get svc -n platform-services

# Deployments
kubectl get deployments -n platform-services
```

### View Logs
```bash
# Tail logs
kubectl logs -f deployment/home-service -n platform-services
kubectl logs -f deployment/smart-observe-service -n platform-services
kubectl logs -f deployment/mcp-query-service -n platform-services

# All pods for a service
kubectl logs -f -l app=smart-observe-service -n platform-services
```

### Debugging
```bash
# Describe pod
kubectl describe pod <pod-name> -n platform-services

# Shell into pod
kubectl exec -it <pod-name> -n platform-services -- /bin/sh

# View events
kubectl get events -n platform-services --sort-by='.lastTimestamp'
```

### Scaling
```bash
# Scale a deployment
kubectl scale deployment home-service --replicas=3 -n platform-services

# Scale all
kubectl scale deployment --all --replicas=2 -n platform-services
```

### Port Forwarding (Alternative)
```bash
kubectl port-forward deployment/home-service 8080:8080 -n platform-services
kubectl port-forward deployment/smart-observe-service 8081:8081 -n platform-services
kubectl port-forward deployment/mcp-query-service 8082:8082 -n platform-services
```

## Configuration Updates

```bash
# Edit ConfigMap
kubectl edit configmap home-service-config -n platform-services

# Restart deployment after config change
kubectl rollout restart deployment/home-service -n platform-services
```

## Rebuilding Images

```bash
# Rebuild a specific service
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .

# For Minikube, use its Docker daemon
eval $(minikube docker-env)
docker build -t smart-observe-service:latest -f svcs/smart-observe-service/Dockerfile .

# Restart pods to use new image
kubectl rollout restart deployment/smart-observe-service -n platform-services
```

## Troubleshooting

### Pods not starting?
```bash
kubectl describe pod <pod-name> -n platform-services
kubectl logs <pod-name> -n platform-services
```

### ImagePullBackOff error?
- Make sure `imagePullPolicy: Never` is set
- For Minikube: `eval $(minikube docker-env)` and rebuild
- Verify image exists: `docker images | grep -E 'home-service|smart-observe|mcp-query'`

### Service not accessible?
```bash
# Check service
kubectl get svc -n platform-services

# Check endpoints
kubectl get endpoints -n platform-services

# Test from within cluster
kubectl run -it --rm debug --image=alpine --restart=Never -n platform-services -- sh
# Then: wget -O- http://smart-observe-service:8081/api/v1/health
```

## File Structure

```
platform-service-v2/
├── deploy-k8s.sh           # Main deployment script
├── cleanup-k8s.sh          # Cleanup script
└── k8s/
    ├── namespace.yaml              # Creates platform-services namespace
    ├── home-service.yaml           # Home service deployment
    ├── smart-observe-service.yaml  # Smart observe deployment
    ├── mcp-query-service.yaml      # MCP query deployment
    ├── README.md                   # Full documentation
    └── QUICKREF.md                 # This file
```
