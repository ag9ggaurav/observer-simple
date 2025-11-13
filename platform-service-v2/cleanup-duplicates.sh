#!/bin/bash

# Script to clean up duplicate teams and services in the database

echo "=== Cleaning up duplicate database entries ==="

# Get the pod name
POD_NAME=$(kubectl get pod -n platform-services -l app=smart-observe-service -o jsonpath='{.items[0].metadata.name}')

echo "Pod: $POD_NAME"

# Create a cleanup SQL script
cat > /tmp/cleanup.sql <<'EOF'
-- Delete duplicate teams, keeping only the first entry of each unique name
DELETE FROM teams 
WHERE id NOT IN (
    SELECT MIN(id) 
    FROM teams 
    GROUP BY name, email
);

-- Delete duplicate services, keeping only the first entry of each unique name
DELETE FROM services 
WHERE id NOT IN (
    SELECT MIN(id) 
    FROM services 
    GROUP BY name, description
);

-- Show remaining teams
SELECT 'Teams after cleanup:' as info;
SELECT id, name, email FROM teams;

-- Show remaining services
SELECT 'Services after cleanup:' as info;
SELECT id, name, description FROM services;
EOF

# Copy SQL script to pod
kubectl cp /tmp/cleanup.sql platform-services/$POD_NAME:/tmp/cleanup.sql

# Execute cleanup in the pod
kubectl exec -n platform-services $POD_NAME -- sh -c "sqlite3 /data/smart-observe.db < /tmp/cleanup.sql"

echo ""
echo "=== Cleanup complete! ==="
echo "Verifying data..."

# Verify teams count
TEAMS_COUNT=$(kubectl exec -n platform-services $POD_NAME -- sqlite3 /data/smart-observe.db "SELECT COUNT(*) FROM teams;")
echo "Total teams: $TEAMS_COUNT"

# Verify services count
SERVICES_COUNT=$(kubectl exec -n platform-services $POD_NAME -- sqlite3 /data/smart-observe.db "SELECT COUNT(*) FROM services;")
echo "Total services: $SERVICES_COUNT"

# Clean up temp file
rm /tmp/cleanup.sql

echo ""
echo "Please refresh the browser page to see the cleaned up dropdowns."
