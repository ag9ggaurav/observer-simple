# Backend build stage
FROM golang:1.25 AS backend-builder

WORKDIR /app

# Install build dependencies for CGO
RUN apt-get update && apt-get install -y gcc libc6-dev && rm -rf /var/lib/apt/lists/*

# Copy go mod files
COPY svcs/mcp-query-service/go.mod svcs/mcp-query-service/go.sum ./

# Download dependencies
RUN go mod download

# Copy source code
COPY svcs/mcp-query-service ./
# COPY svcs/shared ../shared

# Build with CGO enabled
RUN CGO_ENABLED=1 GOOS=linux go build -o mcp-query-service ./backend

# Frontend build stage
FROM node:18-alpine AS frontend-builder

WORKDIR /app/frontend

# Configure npm for restricted networks
RUN npm config set strict-ssl false && \
    npm config set registry http://registry.npmjs.org/

# Copy package files
COPY svcs/mcp-query-service/frontend/package*.json ./

# Install dependencies
RUN npm install --legacy-peer-deps

# Copy frontend source
COPY svcs/mcp-query-service/frontend ./

# Build with PUBLIC_URL for subpath deployment
ENV PUBLIC_URL=/platform-services/mcp-query
ENV REACT_APP_API_URL=""
# Build frontend
RUN npm run build

# Final stage - Use Debian for glibc compatibility
FROM debian:bookworm-slim

# Install runtime dependencies
RUN apt-get update && \
    apt-get install -y ca-certificates curl sqlite3 && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /root/

# Copy backend binary
COPY --from=backend-builder /app/mcp-query-service .

# Copy frontend build
COPY --from=frontend-builder /app/frontend/build ./frontend/build

# Create data directory
RUN mkdir -p /data

EXPOSE 8082

CMD ["./mcp-query-service"]
