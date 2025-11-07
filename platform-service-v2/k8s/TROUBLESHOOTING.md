# Kubernetes Deployment Troubleshooting

## Common Build Issues

### 1. SSL/TLS Certificate Errors During Build

**Symptoms:**
```
error:0A000086:SSL routines:tls_post_process_server_certificate:certificate verify failed
```

**Cause:** Corporate proxy/firewall with SSL inspection or self-signed certificates

**Solutions Applied:**
- Alpine package manager: Changed to HTTP repositories
- npm: Disabled strict-SSL and uses HTTP registry

**Files Modified:**
- All `Dockerfile` files use HTTP for package downloads

### 2. npm 403 Forbidden Errors

**Symptoms:**
```
npm error code E403
npm error 403 403 Forbidden - GET https://registry.npmjs.org/package-name
```

**Cause:** Corporate firewall blocking npm registry or requiring authentication

**Solutions Applied:**
- Changed `npm ci` to `npm install --legacy-peer-deps`
- Using HTTP registry: `http://registry.npmjs.org/`
- Disabled SSL verification: `npm config set strict-ssl false`

### 3. Slow Docker Builds

**Cause:** Downloading large base images and npm packages

**Solutions:**
- First build: 10-15 minutes (downloads everything)
- Subsequent builds: 2-5 minutes (uses Docker cache)
- Tip: Don't change package.json frequently to maximize cache hits

### 4. ImagePullBackOff in Kubernetes

**Symptoms:**
```
kubectl get pods -n platform-services
NAME                                    READY   STATUS             
home-service-xxx                        0/1     ImagePullBackOff
```

**Cause:** Kubernetes can't find the local Docker image

**Solutions:**

**For Docker Desktop:**
```bash
# Images are automatically available
docker images | grep home-service
```

**For Minikube:**
```bash
# Point to Minikube's Docker daemon
eval $(minikube docker-env)

# Rebuild images in Minikube's Docker
cd platform-service-v2
./deploy-k8s.sh
```

**For Kind:**
```bash
# Load images into Kind
kind load docker-image home-service:latest
kind load docker-image smart-observe-service:latest
kind load docker-image mcp-query-service:latest
```

### 5. Build Context Too Large

**Symptoms:**
```
=> [internal] load build context  120.5s
=> => transferring context: 500MB
```

**Cause:** node_modules or other large directories being copied

**Solutions:**
1. Create/update `.dockerignore`:
```
node_modules
.git
.DS_Store
*.log
dist
build
```

2. Clean build artifacts:
```bash
find . -name "node_modules" -type d -prune -exec rm -rf '{}' +
find . -name "build" -type d -prune -exec rm -rf '{}' +
```

### 6. Go Build Failures

**Symptoms:**
```
ERROR: failed to compute cache key: "/go.sum": not found
```

**Solution:** Already fixed - removed non-existent root-level go.mod/go.sum copy

### 7. Out of Disk Space

**Symptoms:**
```
ERROR: failed to solve: write /var/lib/docker/...: no space left on device
```

**Solutions:**
```bash
# Clean up Docker
docker system prune -a --volumes

# Remove old images
docker image prune -a

# Check disk usage
docker system df
```

## Network/Proxy Configuration

If you're behind a corporate proxy, you may need to:

### Docker Daemon Proxy

Create/edit `~/.docker/config.json`:
```json
{
  "proxies": {
    "default": {
      "httpProxy": "http://proxy.company.com:8080",
      "httpsProxy": "http://proxy.company.com:8080",
      "noProxy": "localhost,127.0.0.1"
    }
  }
}
```

### Build-time Proxy

Add to Dockerfile if needed:
```dockerfile
ENV HTTP_PROXY=http://proxy.company.com:8080
ENV HTTPS_PROXY=http://proxy.company.com:8080
ENV NO_PROXY=localhost,127.0.0.1
```

## Kubernetes Issues

### Pods Stuck in Pending

**Check:**
```bash
kubectl describe pod <pod-name> -n platform-services
```

**Common causes:**
- Insufficient resources (CPU/memory)
- PVC can't be bound (check PV availability)
- Node selector/taints

### Pods CrashLoopBackOff

**Check logs:**
```bash
kubectl logs <pod-name> -n platform-services
kubectl logs <pod-name> -n platform-services --previous
```

**Common causes:**
- Application error on startup
- Missing environment variables
- Database connection issues
- File permissions

### Services Not Accessible

**Check:**
```bash
kubectl get svc -n platform-services
kubectl get endpoints -n platform-services
```

**Test from within cluster:**
```bash
kubectl run debug --rm -it --image=alpine -n platform-services -- sh
# apk add curl
# curl http://home-service:8080/health
```

## Quick Fixes

### Restart Everything

```bash
# Restart all deployments
kubectl rollout restart deployment -n platform-services

# Force delete and recreate
kubectl delete namespace platform-services
./deploy-k8s.sh
```

### Check Build Progress

```bash
# Watch Docker build
docker ps

# See build logs
docker logs -f <container-id>
```

### Verify Images Built

```bash
# List images
docker images | grep -E 'home-service|smart-observe|mcp-query'

# Should show:
# home-service:latest
# smart-observe-service:latest
# mcp-query-service:latest
```

### Manual Build Test

```bash
# Test building one service
cd platform-service-v2
docker build -t home-service:latest -f svcs/home-service/Dockerfile .

# Test running locally
docker run -p 8080:8080 home-service:latest

# Open browser to http://localhost:8080
```

## Getting Help

1. **Check deployment logs:**
   ```bash
   tail -f deploy.log
   ```

2. **Check pod status:**
   ```bash
   kubectl get pods -n platform-services -w
   ```

3. **Describe failing pod:**
   ```bash
   kubectl describe pod <pod-name> -n platform-services
   ```

4. **View events:**
   ```bash
   kubectl get events -n platform-services --sort-by='.lastTimestamp'
   ```

5. **Check resource usage:**
   ```bash
   kubectl top pods -n platform-services
   kubectl top nodes
   ```

## Contact Information

For persistent issues:
- Check main README: `k8s/README.md`
- Review deployment summary: `k8s/DEPLOYMENT-SUMMARY.md`
- Architecture details: `k8s/ARCHITECTURE-DIAGRAM.md`
