#!/bin/bash

# Script to fix smart-observe-service backend files

cd /Users/abhgaurav/Development/Dev/observe-simple-helm/platform-service-v2/svcs/smart-observe-service/backend

echo "Fixing handlers/projects.go..."
cp /Users/abhgaurav/Development/Dev/observe-simple-helm/platform-service/backend/projects.go handlers/projects.go

# Fix package and imports
perl -i -pe 's/^package main/package handlers/' handlers/projects.go
perl -0777 -i -pe 's/(import \(.*?)(\"github\.com\/gin-gonic\/gin\")/$1"github.com\/gin-gonic\/gin"\n\t"gopkg.in\/yaml.v3"\n\t"github.com\/yourusername\/observe-platform\/svcs\/smart-observe-service\/backend\/models"/s' handlers/projects.go

# Replace types and db references
perl -i -pe 's/\bProject\b/models.Project/g unless /^package|^import|^\/\//' handlers/projects.go
perl -i -pe 's/\bdb\./models.GetDB()./g' handlers/projects.go

# Capitalize exported functions
perl -i -pe 's/^func (createProject|listProjects|getProject|regenerateToken|deleteProject|suspendProject|activateProject|syncAllTokensToHelm)\(/func \u$1(/g' handlers/projects.go

echo "Done!"
