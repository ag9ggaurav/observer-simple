#!/bin/bash

# Test script to verify both frontend and backend are deployed

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}Testing Platform Services Deployment${NC}"
echo -e "${YELLOW}=====================================${NC}\n"

# Function to test endpoint
test_endpoint() {
    local name=$1
    local url=$2
    local expected=$3
    
    echo -n "Testing ${name}... "
    
    response=$(curl -s -w "\n%{http_code}" "$url" 2>/dev/null || echo "000")
    http_code=$(echo "$response" | tail -n 1)
    body=$(echo "$response" | head -n -1)
    
    if [ "$http_code" = "$expected" ]; then
        echo -e "${GREEN}✓${NC} (HTTP $http_code)"
        return 0
    else
        echo -e "${RED}✗${NC} (HTTP $http_code)"
        return 1
    fi
}

echo -e "${YELLOW}1. Testing Home Service (Port 30080)${NC}"
test_endpoint "Frontend (HTML)" "http://localhost:30080/" "200"
test_endpoint "Health Check" "http://localhost:30080/health" "200"
test_endpoint "Static Files" "http://localhost:30080/static/js/main.4f015f45.js" "200" || echo -e "${YELLOW}   (Static file path may vary)${NC}"
echo ""

echo -e "${YELLOW}2. Testing Smart Observe Service (Port 30081)${NC}"
test_endpoint "Frontend (HTML)" "http://localhost:30081/" "200"
test_endpoint "Health Check" "http://localhost:30081/health" "200"
test_endpoint "API Health" "http://localhost:30081/api/v1/health" "200"
echo ""

echo -e "${YELLOW}3. Testing MCP Query Service (Port 30082)${NC}"
test_endpoint "Frontend (HTML)" "http://localhost:30082/" "200"
test_endpoint "Health Check" "http://localhost:30082/health" "200"
echo ""

echo -e "${YELLOW}4. Verifying HTML Content${NC}"
if curl -s http://localhost:30080/ | grep -q "<div id=\"root\">"; then
    echo -e "${GREEN}✓${NC} Home service serves React app"
else
    echo -e "${RED}✗${NC} Home service HTML check failed"
fi

if curl -s http://localhost:30081/ | grep -q "<div id=\"root\">"; then
    echo -e "${GREEN}✓${NC} Smart Observe service serves React app"
else
    echo -e "${RED}✗${NC} Smart Observe service HTML check failed"
fi

if curl -s http://localhost:30082/ | grep -q "<div id=\"root\">"; then
    echo -e "${GREEN}✓${NC} MCP Query service serves React app"
else
    echo -e "${RED}✗${NC} MCP Query service HTML check failed"
fi
echo ""

echo -e "${YELLOW}5. Checking Kubernetes Resources${NC}"
kubectl get pods -n platform-services
echo ""
kubectl get svc -n platform-services
echo ""

echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}Test Complete!${NC}"
echo -e "${GREEN}=====================================${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo -e "  1. Open http://localhost:30080 in your browser"
echo -e "  2. Login with credentials"
echo -e "  3. Navigate to services"
echo ""
