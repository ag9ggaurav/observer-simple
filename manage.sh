#!/bin/bash

# Custom Metrics Infrastructure - Helper Script
# This script provides common operations for managing the deployment

set -e

NAMESPACE="custom-metrics"
RELEASE_NAME="custom-metrics-infra"
HELM_CHART="./helm"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

function print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

function print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

function print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

function check_prerequisites() {
    print_info "Checking prerequisites..."
    
    if ! command -v kubectl &> /dev/null; then
        print_error "kubectl not found. Please install kubectl."
        exit 1
    fi
    
    if ! command -v helm &> /dev/null; then
        print_error "helm not found. Please install Helm 3."
        exit 1
    fi
    
    print_info "Prerequisites check passed ✓"
}

function install() {
    print_info "Installing Custom Metrics Infrastructure..."
    
    helm install $RELEASE_NAME $HELM_CHART \
        --namespace $NAMESPACE \
        --create-namespace \
        "$@"
    
    print_info "Installation complete!"
    print_info "Run './manage.sh status' to check deployment status"
}

function upgrade() {
    print_info "Upgrading Custom Metrics Infrastructure..."
    
    helm upgrade $RELEASE_NAME $HELM_CHART \
        --namespace $NAMESPACE \
        "$@"
    
    print_info "Upgrade complete!"
}

function uninstall() {
    print_warn "This will remove all components of Custom Metrics Infrastructure"
    read -p "Are you sure? (yes/no): " confirm
    
    if [ "$confirm" == "yes" ]; then
        print_info "Uninstalling..."
        helm uninstall $RELEASE_NAME --namespace $NAMESPACE
        
        read -p "Delete namespace '$NAMESPACE'? (yes/no): " delete_ns
        if [ "$delete_ns" == "yes" ]; then
            kubectl delete namespace $NAMESPACE
            print_info "Namespace deleted"
        fi
        
        print_info "Uninstallation complete!"
    else
        print_info "Uninstall cancelled"
    fi
}

function status() {
    print_info "Checking deployment status..."
    
    echo ""
    echo "=== Helm Release ==="
    helm list -n $NAMESPACE
    
    echo ""
    echo "=== Pods ==="
    kubectl get pods -n $NAMESPACE
    
    echo ""
    echo "=== Services ==="
    kubectl get svc -n $NAMESPACE
    
    echo ""
    echo "=== HPAs ==="
    kubectl get hpa -n $NAMESPACE
}

function logs() {
    component=${1:-""}
    
    if [ -z "$component" ]; then
        print_error "Please specify component: agent, gateway, api, or grafana"
        exit 1
    fi
    
    case $component in
        agent)
            kubectl logs -n $NAMESPACE -l app=otel-collector-agent --tail=100 -f
            ;;
        gateway)
            kubectl logs -n $NAMESPACE -l app=otel-collector-gateway --tail=100 -f
            ;;
        api)
            kubectl logs -n $NAMESPACE -l app=platform-api --tail=100 -f
            ;;
        grafana)
            kubectl logs -n $NAMESPACE -l app=grafana --tail=100 -f
            ;;
        *)
            print_error "Unknown component: $component"
            print_info "Valid components: agent, gateway, api, grafana"
            exit 1
            ;;
    esac
}

function port_forward() {
    component=${1:-""}
    
    case $component in
        grafana)
            print_info "Port-forwarding Grafana to http://localhost:3000"
            kubectl port-forward -n $NAMESPACE svc/grafana 3000:80
            ;;
        prometheus)
            print_info "Port-forwarding Prometheus endpoint to http://localhost:9464"
            kubectl port-forward -n $NAMESPACE svc/otel-collector-gateway 9464:9464
            ;;
        otlp)
            print_info "Port-forwarding OTLP endpoints to localhost:4317 (gRPC) and localhost:4318 (HTTP)"
            kubectl port-forward -n $NAMESPACE svc/otel-collector-agent 4317:4317 4318:4318
            ;;
        api)
            print_info "Port-forwarding Platform API to http://localhost:8080"
            kubectl port-forward -n $NAMESPACE svc/platform-api 8080:80
            ;;
        *)
            print_error "Please specify component: grafana, prometheus, otlp, or api"
            exit 1
            ;;
    esac
}

function test_metrics() {
    print_info "Testing Prometheus metrics endpoint..."
    
    kubectl port-forward -n $NAMESPACE svc/otel-collector-gateway 9464:9464 &
    PF_PID=$!
    
    sleep 3
    
    if curl -s http://localhost:9464/metrics > /dev/null; then
        print_info "Metrics endpoint is accessible ✓"
        curl -s http://localhost:9464/metrics | grep -E "^(custom_|application_|business_|platform_)" | head -10
    else
        print_error "Failed to access metrics endpoint"
    fi
    
    kill $PF_PID
}

function restart() {
    component=${1:-"all"}
    
    case $component in
        agent)
            kubectl rollout restart daemonset/otel-collector-agent -n $NAMESPACE
            ;;
        gateway)
            kubectl rollout restart deployment/otel-collector-gateway -n $NAMESPACE
            ;;
        api)
            kubectl rollout restart deployment/platform-api -n $NAMESPACE
            ;;
        grafana)
            kubectl rollout restart deployment/grafana -n $NAMESPACE
            ;;
        all)
            kubectl rollout restart daemonset/otel-collector-agent -n $NAMESPACE
            kubectl rollout restart deployment/otel-collector-gateway -n $NAMESPACE
            kubectl rollout restart deployment/platform-api -n $NAMESPACE
            kubectl rollout restart deployment/grafana -n $NAMESPACE
            ;;
        *)
            print_error "Unknown component: $component"
            print_info "Valid components: agent, gateway, api, grafana, all"
            exit 1
            ;;
    esac
    
    print_info "Restart initiated for: $component"
}

function validate() {
    print_info "Validating Helm chart..."
    
    helm lint $HELM_CHART
    
    print_info "Running dry-run..."
    helm install $RELEASE_NAME $HELM_CHART \
        --namespace $NAMESPACE \
        --dry-run --debug > /dev/null
    
    print_info "Validation complete ✓"
}

function usage() {
    cat << EOF
Custom Metrics Infrastructure Management Script

Usage: $0 <command> [options]

Commands:
  install           Install the infrastructure
  upgrade           Upgrade the infrastructure
  uninstall         Uninstall the infrastructure
  status            Show deployment status
  logs <component>  Tail logs for component (agent|gateway|api|grafana)
  port-forward <c>  Port-forward to component (grafana|prometheus|otlp|api)
  test-metrics      Test Prometheus metrics endpoint
  restart <comp>    Restart component (agent|gateway|api|grafana|all)
  validate          Validate Helm chart
  help              Show this help message

Examples:
  $0 install
  $0 install --set grafana.adminPassword=mypass
  $0 upgrade
  $0 logs gateway
  $0 port-forward grafana
  $0 restart all

EOF
}

# Main script logic
check_prerequisites

case ${1:-} in
    install)
        shift
        install "$@"
        ;;
    upgrade)
        shift
        upgrade "$@"
        ;;
    uninstall)
        uninstall
        ;;
    status)
        status
        ;;
    logs)
        logs "$2"
        ;;
    port-forward)
        port_forward "$2"
        ;;
    test-metrics)
        test_metrics
        ;;
    restart)
        restart "${2:-all}"
        ;;
    validate)
        validate
        ;;
    help|--help|-h)
        usage
        ;;
    *)
        print_error "Unknown command: ${1:-}"
        echo ""
        usage
        exit 1
        ;;
esac
