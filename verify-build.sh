#!/bin/bash

echo "========================================="
echo "TypeScript Build Verification"
echo "========================================="
echo ""

cd /workspaces/fv/backend

echo "✓ Installing dependencies..."
npm install --silent 2>/dev/null

echo "✓ Running TypeScript compiler..."
npm run build

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ BUILD SUCCESSFUL!"
  echo ""
  echo "Compiled files in: /workspaces/fv/backend/dist/"
  echo ""
  ls -la dist/ | head -10
  echo ""
else
  echo ""
  echo "❌ BUILD FAILED - TypeScript compilation errors found"
  exit 1
fi
