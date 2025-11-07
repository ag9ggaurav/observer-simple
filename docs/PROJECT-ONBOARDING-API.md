# Project Onboarding API

The Platform Service now supports project onboarding with automatic API token generation and Helm configuration updates.

## Overview

When you create a project, the system:
1. Generates a secure API token (64-character hex string)
2. Stores the token hash in the database
3. Returns the plain token (ONLY ONCE - save it!)
4. Automatically updates `helm/values.yaml` with the new token
5. Applies the updated configuration to Kubernetes OTel Gateway

## API Endpoints

### 1. Create Project (Onboard)

**POST** `/api/v1/projects`

Creates a new project and generates an API token.

**Request:**
```json
{
  "name": "my-awesome-project",
  "description": "Production monitoring for my app",
  "team_id": "team-platform",
  "environment": "production",
  "created_by": "admin@company.com"
}
```

**Response:**
```json
{
  "project": {
    "id": "proj-123-456",
    "name": "my-awesome-project",
    "description": "Production monitoring for my app",
    "team_id": "team-platform",
    "api_token": "hashed_token_here",
    "environment": "production",
    "status": "active",
    "created_at": "2025-10-30T10:00:00Z",
    "created_by": "admin@company.com"
  },
  "message": "Project created successfully. Save the API token - it won't be shown again!",
  "token": "a1b2c3d4e5f6...full64charactertoken"
}
```

⚠️ **IMPORTANT**: Save the `token` value immediately! It cannot be retrieved later.

### 2. List Projects

**GET** `/api/v1/projects`

Returns all projects (without plain tokens).

**Response:**
```json
{
  "projects": [
    {
      "id": "proj-123",
      "name": "my-project",
      "status": "active",
      ...
    }
  ],
  "count": 1
}
```

### 3. Get Project

**GET** `/api/v1/projects/:id`

Get details of a specific project.

### 4. Regenerate Token

**POST** `/api/v1/projects/:id/regenerate-token`

Generates a new API token for an existing project. Old token is invalidated.

**Response:**
```json
{
  "message": "Token regenerated successfully. Save it - it won't be shown again!",
  "token": "new_64_character_token",
  "project": { ... }
}
```

### 5. Suspend Project

**POST** `/api/v1/projects/:id/suspend`

Temporarily suspends a project (metrics will be rejected).

### 6. Activate Project

**POST** `/api/v1/projects/:id/activate`

Reactivates a suspended project.

### 7. Delete Project

**DELETE** `/api/v1/projects/:id`

Permanently deletes a project and removes its token from Helm configuration.

### 8. Sync All Tokens

**POST** `/api/v1/projects/sync-tokens`

Manually syncs all active project tokens to Helm values (admin operation).

## Using the API Token

Once you have your API token, use it with Basic Authentication:

### curl Example:
```bash
curl -X POST http://localhost:30318/v1/metrics \
  -u "my-awesome-project:a1b2c3d4e5f6...token" \
  -H "Content-Type: application/json" \
  -d '{"resourceMetrics":[]}'
```

### Python Example:
```python
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
import base64

# Your project credentials
project_name = "my-awesome-project"
api_token = "a1b2c3d4e5f6...your64chartoken"

# Create auth header
credentials = f"{project_name}:{api_token}"
auth_header = base64.b64encode(credentials.encode()).decode()

exporter = OTLPMetricExporter(
    endpoint='http://localhost:30318/v1/metrics',
    headers={
        'Authorization': f'Basic {auth_header}'
    }
)
```

## Helm Configuration

The system automatically updates `helm/values.yaml`:

```yaml
authentication:
  enabled: true
  type: basicauth
  tokens:
    - "b17e3a0da9f4dfaa0cdfba4d88e0784a368c877ecc2ae71b8d7f6925654ceccb"  # platform-api
    - "a1b2c3d4e5f6...token"  # my-awesome-project (auto-added)
  token_comments:
    "a1b2c3d4e5f6...token": "my-awesome-project"
```

And applies the configuration to Kubernetes:
```bash
helm template ... | kubectl apply -f -
kubectl delete pod -l app=otel-collector-gateway -n custom-metrics
```

## Environment Variables

Configure the backend with these environment variables:

- `HELM_VALUES_PATH`: Path to helm/values.yaml (default: `../helm/values.yaml`)
- `HELM_CHART_PATH`: Path to Helm chart directory (default: `../helm`)
- `NAMESPACE`: Kubernetes namespace (default: `custom-metrics`)

## Security Notes

1. **Token Storage**: Tokens are hashed (SHA256) before storage
2. **One-time Display**: Plain tokens are only shown once during creation/regeneration
3. **HTTPS Required**: In production, always use HTTPS for API calls
4. **Token Rotation**: Regenerate tokens periodically for security
5. **Audit Trail**: All project operations are logged with `created_by` field

## Example Workflow

```bash
# 1. Create a new project
curl -X POST http://localhost:8080/api/v1/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-admin-token" \
  -d '{
    "name": "production-app",
    "description": "Production metrics",
    "team_id": "team-platform",
    "environment": "production",
    "created_by": "admin@company.com"
  }'

# Response includes token - SAVE IT!
# {
#   "token": "abc123...def456",
#   ...
# }

# 2. Use the token to send metrics
curl -X POST http://localhost:30318/v1/metrics \
  -u "production-app:abc123...def456" \
  -H "Content-Type: application/json" \
  -d '{"resourceMetrics":[]}'

# 3. If token is compromised, regenerate
curl -X POST http://localhost:8080/api/v1/projects/proj-123/regenerate-token \
  -H "Authorization: Bearer your-admin-token"

# 4. Suspend project if needed
curl -X POST http://localhost:8080/api/v1/projects/proj-123/suspend \
  -H "Authorization: Bearer your-admin-token"
```

## Database Schema

```sql
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  team_id TEXT NOT NULL,
  api_token TEXT UNIQUE NOT NULL,  -- SHA256 hash
  environment TEXT,
  status TEXT DEFAULT 'active',
  created_at DATETIME,
  updated_at DATETIME,
  created_by TEXT
);
```

## Future Enhancements

- [ ] Token expiration dates
- [ ] IP whitelisting per project
- [ ] Rate limiting per token
- [ ] Metrics usage tracking per project
- [ ] Cost allocation per project
- [ ] Webhook notifications for token events
