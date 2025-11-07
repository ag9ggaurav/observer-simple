FROM golang:1.25-alpine AS backend-builder

WORKDIR /app

# Copy go mod files
COPY svcs/home-service/go.mod svcs/home-service/go.sum ./svcs/home-service/

# Download dependencies
RUN cd svcs/home-service && go mod download

# Copy source code
COPY svcs/home-service ./svcs/home-service
#COPY svcs/shared ./svcs/shared

# Build
RUN cd svcs/home-service && CGO_ENABLED=0 GOOS=linux go build -o /app/home-service ./backend

# Frontend build stage
FROM node:18-alpine AS frontend-builder

WORKDIR /app/frontend

# Configure npm for restricted networks
RUN npm config set strict-ssl false && \
    npm config set registry http://registry.npmjs.org/

# Copy package files
COPY svcs/home-service/frontend/package*.json ./

# Install dependencies (using install instead of ci for better compatibility)
RUN npm install --legacy-peer-deps

# Copy frontend source
COPY svcs/home-service/frontend ./
ENV REACT_APP_API_URL=""
# Build frontend
RUN npm run build

# Final stage
FROM alpine:latest

# Use HTTP repositories to avoid SSL issues during build
RUN sed -i 's|https://dl-cdn.alpinelinux.org|http://dl-cdn.alpinelinux.org|g' /etc/apk/repositories && \
    apk update && \
    apk add --no-cache ca-certificates curl

WORKDIR /root/

# Copy backend binary
COPY --from=backend-builder /app/home-service .

# Copy frontend build
COPY --from=frontend-builder /app/frontend/build ./frontend/build

EXPOSE 8080 3000

CMD ["./home-service"]
