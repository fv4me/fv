#!/bin/bash

# QUICK START GUIDE FOR FAMILY VAULT

echo "╔════════════════════════════════════════════════════════════╗"
echo "║        Family Vault - Quick Start Guide                    ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}STEP 1: Check Prerequisites${NC}"
echo "Checking Docker and Docker Compose..."
if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
    echo -e "${GREEN}✓ Docker and Docker Compose installed${NC}"
else
    echo -e "${YELLOW}✗ Docker or Docker Compose not found${NC}"
    echo "  Visit: https://docs.docker.com/get-docker/"
    exit 1
fi
echo ""

echo -e "${BLUE}STEP 2: Start Services${NC}"
echo "Building and starting services (this may take a minute)..."
echo ""
docker-compose up -d

echo "Waiting for services to be ready..."
sleep 10

# Check if backend is running
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if curl -s http://localhost:3001/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Backend is ready!${NC}"
        break
    fi
    attempt=$((attempt + 1))
    if [ $attempt -lt $max_attempts ]; then
        echo "  Waiting... ($attempt/$max_attempts)"
        sleep 2
    fi
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${YELLOW}Backend may still be starting. Check with: docker-compose logs backend${NC}"
fi
echo ""

echo -e "${BLUE}STEP 3: Service Status${NC}"
docker-compose ps
echo ""

echo -e "${BLUE}STEP 4: Test Authentication${NC}"
echo "Logging in as admin user (someone)..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"userTag":"someone","password":"someone123"}')

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    echo -e "${GREEN}✓ Login successful!${NC}"
    echo "Token: ${TOKEN:0:30}..."
    echo ""
    
    echo -e "${BLUE}STEP 5: Create & Upload Test Document${NC}"
    echo "Creating test file..."
    echo "This is a sample document" > /tmp/test_doc.txt
    
    echo "Uploading document..."
    UPLOAD_RESPONSE=$(curl -s -X POST http://localhost:3001/api/documents/upload \
      -H "Authorization: Bearer $TOKEN" \
      -F "file=@/tmp/test_doc.txt" \
      -F "documentType=aadhar")
    
    DOC_ID=$(echo "$UPLOAD_RESPONSE" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
    
    if [ -n "$DOC_ID" ]; then
        echo -e "${GREEN}✓ Document uploaded successfully!${NC}"
        echo "Document ID: $DOC_ID"
        echo ""
        
        echo -e "${BLUE}STEP 6: List Documents${NC}"
        echo "Fetching document list..."
        curl -s -X GET http://localhost:3001/api/documents/list \
          -H "Authorization: Bearer $TOKEN" | jq .
        echo ""
        
        echo -e "${BLUE}STEP 7: Get Statistics${NC}"
        echo "Fetching statistics..."
        curl -s -X GET http://localhost:3001/api/documents/stats \
          -H "Authorization: Bearer $TOKEN" | jq .
        echo ""
    else
        echo -e "${YELLOW}✗ Document upload failed${NC}"
        echo "Response: $UPLOAD_RESPONSE"
    fi
else
    echo -e "${YELLOW}✗ Login failed${NC}"
    echo "Response: $LOGIN_RESPONSE"
    echo "Check services: docker-compose logs backend"
fi

echo -e "${BLUE}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}Setup Complete!${NC}"
echo ""
echo "📝 Default Credentials:"
echo "   User: someone | Password: someone123 (Admin)"
echo "   User: abhijit | Password: abhijit123 (User)"
echo "   User: j       | Password: j123 (User)"
echo "   User: aadi    | Password: aadi123 (User)"
echo ""
echo "📚 Documentation:"
echo "   • SETUP.md - Detailed installation guide"
echo "   • API_REFERENCE.md - Complete API documentation"
echo "   • cli_test.sh - Test with CLI"
echo "   • comprehensive_test.sh - Full test suite"
echo ""
echo "🌐 Services:"
echo "   • Backend API: http://localhost:3001"
echo "   • MinIO Console: http://localhost:9001"
echo "     (Credentials: minioadmin / minioadmin)"
echo "   • PostgreSQL: localhost:5432"
echo ""
echo "🛑 Stop services:"
echo "   docker-compose down"
echo ""
echo -e "${BLUE}════════════════════════════════════════════════════════════${NC}"
