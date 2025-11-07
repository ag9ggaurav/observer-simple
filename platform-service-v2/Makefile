.PHONY: all build test clean dev deploy

# Variables
SERVICES := home-service smart-observe-service mcp-query-service
DOCKER_REGISTRY ?= your-registry.io/platform
VERSION ?= $(shell git describe --tags --always --dirty)

# Default target
all: build

# Build all services
build:
	@echo "Building all services..."
	@for svc in $(SERVICES); do \
		$(MAKE) build-$$svc; \
	done

# Build individual services
build-home-service:
	@echo "Building home-service..."
	cd svcs/home-service && go build -o ../../bin/home-service ./backend

build-smart-observe-service:
	@echo "Building smart-observe-service..."
	cd svcs/smart-observe-service && go build -o ../../bin/smart-observe-service ./backend

build-mcp-query-service:
	@echo "Building mcp-query-service..."
	cd svcs/mcp-query-service && go build -o ../../bin/mcp-query-service ./backend

# Docker builds
docker-build:
	@echo "Building Docker images..."
	@for svc in $(SERVICES); do \
		docker build -t $(DOCKER_REGISTRY)/$$svc:$(VERSION) -f svcs/$$svc/Dockerfile .; \
	done

docker-push:
	@echo "Pushing Docker images..."
	@for svc in $(SERVICES); do \
		docker push $(DOCKER_REGISTRY)/$$svc:$(VERSION); \
	done

# Development
dev:
	@echo "Starting development environment..."
	docker-compose up --build

dev-down:
	docker-compose down -v

# Testing
test:
	@echo "Running tests..."
	@for svc in $(SERVICES); do \
		cd svcs/$$svc && go test ./... -v; \
	done

test-coverage:
	@echo "Running tests with coverage..."
	@for svc in $(SERVICES); do \
		cd svcs/$$svc && go test ./... -coverprofile=coverage.out; \
	done

# Linting
lint:
	@echo "Running linters..."
	@for svc in $(SERVICES); do \
		cd svcs/$$svc && golangci-lint run; \
	done

# Deployment
deploy-dev:
	@echo "Deploying to development..."
	./scripts/deploy.sh development

deploy-staging:
	@echo "Deploying to staging..."
	./scripts/deploy.sh staging

deploy-prod:
	@echo "Deploying to production..."
	./scripts/deploy.sh production

# Clean
clean:
	@echo "Cleaning build artifacts..."
	rm -rf bin/
	rm -rf svcs/*/coverage.out
	docker-compose down -v

# Help
help:
	@echo "Available targets:"
	@echo "  build              - Build all services"
	@echo "  build-<service>    - Build individual service"
	@echo "  docker-build       - Build Docker images"
	@echo "  docker-push        - Push Docker images"
	@echo "  dev                - Start development environment"
	@echo "  test               - Run tests"
	@echo "  test-coverage      - Run tests with coverage"
	@echo "  lint               - Run linters"
	@echo "  deploy-dev         - Deploy to development"
	@echo "  deploy-staging     - Deploy to staging"
	@echo "  deploy-prod        - Deploy to production"
	@echo "  clean              - Clean build artifacts"
