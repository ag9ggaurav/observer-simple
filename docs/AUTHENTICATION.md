# OTel Gateway Authentication Guide

This guide shows how to secure your OTel Gateway endpoint with authentication.

## Option 1: API Key Authentication (Recommended for Start)

### How It Works
- Clients send an API key in HTTP headers
- OTel Gateway validates the key using the `auth` extension
- Simple to implement and manage

### Implementation Steps

#### Step 1: Create API Key Secret

```bash
# Generate a strong API key
API_KEY=$(openssl rand -hex 32)
echo "Your API Key: $API_KEY"

# Create Kubernetes secret
kubectl create secret generic otel-api-keys \
  --from-literal=api-key-1="$API_KEY" \
  --namespace=custom-metrics
```

#### Step 2: Update Gateway ConfigMap

Add the `bearertokenauth` extension to `helm/templates/configmap-gateway.yaml`:

```yaml
extensions:
  # Health check extension
  health_check:
    endpoint: 0.0.0.0:13133
  
  # Bearer token authentication
  bearertokenauth:
    scheme: "Bearer"
    bearer_token: "${OTEL_API_KEY}"  # From environment variable

receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        auth:
          authenticator: bearertokenauth
      http:
        endpoint: 0.0.0.0:4318
        auth:
          authenticator: bearertokenauth
```

#### Step 3: Update Gateway Deployment

Mount the secret as an environment variable in `helm/templates/otel-gateway-deployment.yaml`:

```yaml
env:
- name: OTEL_API_KEY
  valueFrom:
    secretKeyRef:
      name: otel-api-keys
      key: api-key-1
```

#### Step 4: Use in Python Client

```python
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter

exporter = OTLPMetricExporter(
    endpoint="https://localhost:30318/v1/metrics",
    headers={
        "Authorization": "Bearer YOUR_API_KEY_HERE"
    }
)
```

#### Step 5: Test

```bash
# Without auth (should fail)
curl -k https://localhost:30318/v1/metrics
# Response: 401 Unauthorized

# With auth (should succeed)
curl -k https://localhost:30318/v1/metrics \
  -H "Authorization: Bearer YOUR_API_KEY_HERE"
```

---

## Option 2: Multiple API Keys (User Management)

### Enhanced Security with Multiple Keys

#### Step 1: Create API Keys for Different Services

```bash
# Generate keys for different services
SERVICE_A_KEY=$(openssl rand -hex 32)
SERVICE_B_KEY=$(openssl rand -hex 32)
ADMIN_KEY=$(openssl rand -hex 32)

# Create secret with multiple keys
kubectl create secret generic otel-api-keys \
  --from-literal=service-a="$SERVICE_A_KEY" \
  --from-literal=service-b="$SERVICE_B_KEY" \
  --from-literal=admin="$ADMIN_KEY" \
  --namespace=custom-metrics
```

#### Step 2: Use Custom Auth Extension

For validating multiple keys, you need a custom authentication approach or use the `oidcauth` extension with a proper OAuth server.

---

## Option 3: mTLS (Mutual TLS) - Most Secure

### How It Works
- Both client and server present certificates
- Server validates client certificate
- Strongest security, no shared secrets

### Implementation Steps

#### Step 1: Generate Client Certificates

```bash
# Create CA for client certificates
openssl genrsa -out client-ca.key 2048
openssl req -new -x509 -key client-ca.key -out client-ca.crt -days 365 \
  -subj "/CN=OTel Client CA/O=ObserveSimple"

# Generate client certificate
openssl genrsa -out client.key 2048
openssl req -new -key client.key -out client.csr \
  -subj "/CN=app-client/O=ObserveSimple"

# Sign client certificate with CA
openssl x509 -req -in client.csr -CA client-ca.crt -CAkey client-ca.key \
  -CAcreateserial -out client.crt -days 365

# Create Kubernetes secret
kubectl create secret generic otel-client-ca \
  --from-file=ca.crt=client-ca.crt \
  --namespace=custom-metrics
```

#### Step 2: Configure Gateway for mTLS

Update `helm/templates/configmap-gateway.yaml`:

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        tls:
          cert_file: /etc/otel/tls/tls.crt
          key_file: /etc/otel/tls/tls.key
          client_ca_file: /etc/otel/client-ca/ca.crt
          client_auth_type: RequireAndVerifyClientCert
      http:
        endpoint: 0.0.0.0:4318
        tls:
          cert_file: /etc/otel/tls/tls.crt
          key_file: /etc/otel/tls/tls.key
          client_ca_file: /etc/otel/client-ca/ca.crt
          client_auth_type: RequireAndVerifyClientCert
```

#### Step 3: Mount Certificates in Deployment

Update `helm/templates/otel-gateway-deployment.yaml`:

```yaml
volumes:
- name: tls-certs
  secret:
    secretName: otel-gateway-tls
- name: client-ca
  secret:
    secretName: otel-client-ca

volumeMounts:
- name: tls-certs
  mountPath: /etc/otel/tls
  readOnly: true
- name: client-ca
  mountPath: /etc/otel/client-ca
  readOnly: true
```

#### Step 4: Use in Python Client

```python
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
import ssl

# Create SSL context with client certificate
ssl_context = ssl.create_default_context()
ssl_context.load_cert_chain(
    certfile='client.crt',
    keyfile='client.key'
)

# For HTTP exporter with mTLS
import requests
session = requests.Session()
session.cert = ('client.crt', 'client.key')
session.verify = 'server-ca.crt'  # Server's CA certificate

exporter = OTLPMetricExporter(
    endpoint="https://localhost:30318/v1/metrics",
    session=session
)
```

---

## Option 4: OAuth 2.0 / OIDC (Enterprise)

### How It Works
- Clients authenticate with OAuth provider (Keycloak, Auth0, etc.)
- Receive JWT token
- Send token with requests
- OTel validates token with OAuth server

### Implementation Steps

#### Step 1: Install OIDC Extension

The OTel Collector has an `oidcauth` extension:

```yaml
extensions:
  oidc:
    issuer_url: https://your-auth-server.com
    audience: otel-gateway
    
receivers:
  otlp:
    protocols:
      http:
        endpoint: 0.0.0.0:4318
        auth:
          authenticator: oidc
```

#### Step 2: Client Authentication

```python
import requests

# Get OAuth token
token_response = requests.post(
    'https://your-auth-server.com/oauth/token',
    data={
        'grant_type': 'client_credentials',
        'client_id': 'your-client-id',
        'client_secret': 'your-client-secret'
    }
)
access_token = token_response.json()['access_token']

# Use token with OTel exporter
exporter = OTLPMetricExporter(
    endpoint="https://localhost:30318/v1/metrics",
    headers={
        "Authorization": f"Bearer {access_token}"
    }
)
```

---

## Comparison Table

| Method | Security Level | Complexity | Use Case |
|--------|---------------|------------|----------|
| **API Key** | Medium | Low | Dev/Testing, Small teams |
| **Multiple Keys** | Medium | Medium | Multi-tenant, Service isolation |
| **mTLS** | High | High | Production, High security |
| **OAuth/OIDC** | High | Very High | Enterprise, Centralized auth |

---

## Recommended Approach for Your Project

### Phase 1: Start with API Key (Quick Win)

1. Generate API keys for approved services
2. Store in Kubernetes secrets
3. Configure OTel Gateway with `bearertokenauth`
4. Update platform-api to manage API keys

### Phase 2: Move to mTLS (Production)

1. Set up certificate infrastructure
2. Generate client certs for each service
3. Configure mTLS on OTel Gateway
4. Distribute certs securely

### Database Schema Addition

Add API key management to your platform:

```sql
-- API Keys table
CREATE TABLE api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key_hash TEXT NOT NULL UNIQUE,
    service_name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    active BOOLEAN DEFAULT 1
);

-- Service metrics mapping
CREATE TABLE service_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_key_id INTEGER REFERENCES api_keys(id),
    metric_id INTEGER REFERENCES metrics(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

This allows your platform to:
- Generate unique API keys for each service
- Track which service sends which metrics
- Revoke keys when needed
- Audit metric submissions

---

## Next Steps

1. Choose authentication method (I recommend starting with **API Key**)
2. I'll help you implement it in the Gateway config
3. Update Python test script with authentication
4. Add API key management to platform-api UI

Which authentication method would you like to implement first?
