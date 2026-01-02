#!/bin/bash

# Advanced Family Vault Test Script
# Comprehensive testing of all API endpoints

set -e

BASE_URL="${1:-http://localhost:3001/api}"
VERBOSE="${2:-false}"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

TESTS_PASSED=0
TESTS_FAILED=0

# Helper function to log
log() {
  echo -e "${BLUE}[*]${NC} $1"
}

success() {
  echo -e "${GREEN}[✓]${NC} $1"
  ((TESTS_PASSED++))
}

error() {
  echo -e "${RED}[✗]${NC} $1"
  ((TESTS_FAILED++))
}

# Header
echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   Family Vault - Comprehensive Test   ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"

# ============================================
# TEST SUITE 1: AUTHENTICATION
# ============================================
echo -e "${BLUE}=== Test Suite 1: Authentication ===${NC}\n"

# Test 1.1: Login with valid credentials
log "Testing login with valid credentials..."
RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"userTag":"someone","password":"someone123"}')

if echo "$RESPONSE" | grep -q '"token"'; then
  TOKEN=$(echo "$RESPONSE" | jq -r '.token')
  success "Login successful, token obtained"
else
  error "Login failed"
  echo "Response: $RESPONSE"
  exit 1
fi

# Test 1.2: Verify token
log "Testing token verification..."
RESPONSE=$(curl -s -X GET "$BASE_URL/auth/verify" \
  -H "Authorization: Bearer $TOKEN")

if echo "$RESPONSE" | jq -e '.user.isAdmin' > /dev/null 2>&1; then
  success "Token verification successful"
else
  error "Token verification failed"
  echo "Response: $RESPONSE"
fi

# Test 1.3: Invalid credentials
log "Testing login with invalid credentials..."
RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"userTag":"someone","password":"wrongpassword"}')

if echo "$RESPONSE" | grep -q '"error"'; then
  success "Invalid credentials properly rejected"
else
  error "Invalid credentials not rejected"
fi

# ============================================
# TEST SUITE 2: DOCUMENT UPLOAD
# ============================================
echo -e "\n${BLUE}=== Test Suite 2: Document Upload ===${NC}\n"

# Create test files
log "Creating test files..."
echo "Sample Aadhar Document Content" > /tmp/test_aadhar.txt
echo "Sample PAN Document Content" > /tmp/test_pan.txt
echo "Sample Passport Document Content" > /tmp/test_passport.txt
success "Test files created"

# Test 2.1: Upload valid document
log "Testing document upload..."
RESPONSE=$(curl -s -X POST "$BASE_URL/documents/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/tmp/test_aadhar.txt" \
  -F "documentType=aadhar")

if echo "$RESPONSE" | jq -e '.document.id' > /dev/null 2>&1; then
  DOC_ID_1=$(echo "$RESPONSE" | jq -r '.document.id')
  success "Document upload successful (ID: ${DOC_ID_1:0:8}...)"
else
  error "Document upload failed"
  echo "Response: $RESPONSE"
fi

# Test 2.2: Upload another document
log "Testing second document upload..."
RESPONSE=$(curl -s -X POST "$BASE_URL/documents/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/tmp/test_pan.txt" \
  -F "documentType=pan")

if echo "$RESPONSE" | jq -e '.document.id' > /dev/null 2>&1; then
  DOC_ID_2=$(echo "$RESPONSE" | jq -r '.document.id')
  success "Second document upload successful (ID: ${DOC_ID_2:0:8}...)"
else
  error "Second document upload failed"
fi

# Test 2.3: Upload third document
log "Testing third document upload..."
RESPONSE=$(curl -s -X POST "$BASE_URL/documents/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/tmp/test_passport.txt" \
  -F "documentType=passport")

if echo "$RESPONSE" | jq -e '.document.id' > /dev/null 2>&1; then
  DOC_ID_3=$(echo "$RESPONSE" | jq -r '.document.id')
  success "Third document upload successful (ID: ${DOC_ID_3:0:8}...)"
else
  error "Third document upload failed"
fi

# ============================================
# TEST SUITE 3: DOCUMENT LISTING & FILTERING
# ============================================
echo -e "\n${BLUE}=== Test Suite 3: Document Listing & Filtering ===${NC}\n"

# Test 3.1: List all documents
log "Testing list all documents..."
RESPONSE=$(curl -s -X GET "$BASE_URL/documents/list" \
  -H "Authorization: Bearer $TOKEN")

COUNT=$(echo "$RESPONSE" | jq -r '.count')
if [ "$COUNT" -ge 3 ]; then
  success "List documents successful (Found $COUNT documents)"
else
  error "List documents failed or count incorrect"
  echo "Response: $RESPONSE"
fi

# Test 3.2: Filter by document type
log "Testing filter by document type (aadhar)..."
RESPONSE=$(curl -s -X GET "$BASE_URL/documents/list?documentType=aadhar" \
  -H "Authorization: Bearer $TOKEN")

if echo "$RESPONSE" | jq -e '.documents[0].documentType' | grep -q "aadhar"; then
  success "Filter by type works correctly"
else
  error "Filter by type failed"
fi

# Test 3.3: Filter by document type (pan)
log "Testing filter by document type (pan)..."
RESPONSE=$(curl -s -X GET "$BASE_URL/documents/list?documentType=pan" \
  -H "Authorization: Bearer $TOKEN")

if echo "$RESPONSE" | jq -e '.count' > /dev/null 2>&1; then
  success "Filter by type (pan) works"
else
  error "Filter by type (pan) failed"
fi

# ============================================
# TEST SUITE 4: DOCUMENT STATISTICS
# ============================================
echo -e "\n${BLUE}=== Test Suite 4: Document Statistics ===${NC}\n"

log "Testing document statistics..."
RESPONSE=$(curl -s -X GET "$BASE_URL/documents/stats" \
  -H "Authorization: Bearer $TOKEN")

if echo "$RESPONSE" | jq -e '.byType' > /dev/null 2>&1; then
  TOTAL_SIZE=$(echo "$RESPONSE" | jq -r '.totalSize')
  success "Statistics retrieved successfully (Total size: $TOTAL_SIZE bytes)"
else
  error "Statistics retrieval failed"
  echo "Response: $RESPONSE"
fi

# ============================================
# TEST SUITE 5: DOCUMENT DOWNLOAD
# ============================================
echo -e "\n${BLUE}=== Test Suite 5: Document Download ===${NC}\n"

log "Testing document download..."
if [ -n "$DOC_ID_1" ]; then
  curl -s -X GET "$BASE_URL/documents/download/$DOC_ID_1" \
    -H "Authorization: Bearer $TOKEN" \
    -o /tmp/downloaded_doc.txt
  
  if [ -f /tmp/downloaded_doc.txt ] && [ -s /tmp/downloaded_doc.txt ]; then
    success "Document download successful"
  else
    error "Document download failed or file is empty"
  fi
else
  error "Cannot test download - no document ID available"
fi

# ============================================
# TEST SUITE 6: MULTI-USER SCENARIO
# ============================================
echo -e "\n${BLUE}=== Test Suite 6: Multi-User Scenario ===${NC}\n"

log "Testing login with different user (abhijit)..."
RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"userTag":"abhijit","password":"abhijit123"}')

if echo "$RESPONSE" | grep -q '"token"'; then
  TOKEN_ABHIJIT=$(echo "$RESPONSE" | jq -r '.token')
  success "Login as abhijit successful"
else
  error "Login as abhijit failed"
fi

log "Testing upload as different user..."
RESPONSE=$(curl -s -X POST "$BASE_URL/documents/upload" \
  -H "Authorization: Bearer $TOKEN_ABHIJIT" \
  -F "file=@/tmp/test_aadhar.txt" \
  -F "documentType=aadhar")

if echo "$RESPONSE" | jq -e '.document.id' > /dev/null 2>&1; then
  DOC_ID_ABHIJIT=$(echo "$RESPONSE" | jq -r '.document.id')
  success "Upload as different user successful"
else
  error "Upload as different user failed"
fi

log "Testing document isolation (abhijit cannot see someone's docs)..."
RESPONSE=$(curl -s -X GET "$BASE_URL/documents/list" \
  -H "Authorization: Bearer $TOKEN_ABHIJIT")

COUNT=$(echo "$RESPONSE" | jq -r '.count')
if [ "$COUNT" -eq 1 ]; then
  success "Document isolation works (abhijit sees only own documents)"
else
  error "Document isolation failed (abhijit can see other users' docs or count incorrect)"
fi

# ============================================
# TEST SUITE 7: ADMIN FEATURES
# ============================================
echo -e "\n${BLUE}=== Test Suite 7: Admin Features ===${NC}\n"

log "Testing admin access to other user's documents..."
RESPONSE=$(curl -s -X GET "$BASE_URL/documents/list?ownerTag=abhijit" \
  -H "Authorization: Bearer $TOKEN")

if echo "$RESPONSE" | jq -e '.count' > /dev/null 2>&1; then
  COUNT=$(echo "$RESPONSE" | jq -r '.count')
  success "Admin can view other user's documents (Count: $COUNT)"
else
  error "Admin cannot view other user's documents"
fi

# ============================================
# TEST SUITE 8: DOCUMENT DELETION
# ============================================
echo -e "\n${BLUE}=== Test Suite 8: Document Deletion ===${NC}\n"

log "Testing document deletion..."
if [ -n "$DOC_ID_3" ]; then
  RESPONSE=$(curl -s -X DELETE "$BASE_URL/documents/$DOC_ID_3" \
    -H "Authorization: Bearer $TOKEN")
  
  if echo "$RESPONSE" | grep -q '"message"'; then
    success "Document deletion successful"
  else
    error "Document deletion failed"
    echo "Response: $RESPONSE"
  fi
else
  error "Cannot test deletion - no document ID available"
fi

# Test 8.2: Verify deletion
log "Verifying document was deleted..."
RESPONSE=$(curl -s -X GET "$BASE_URL/documents/list" \
  -H "Authorization: Bearer $TOKEN")

if ! echo "$RESPONSE" | grep -q "$DOC_ID_3"; then
  success "Document deletion verified"
else
  error "Document still exists after deletion"
fi

# ============================================
# TEST SUITE 9: ACCESS CONTROL
# ============================================
echo -e "\n${BLUE}=== Test Suite 9: Access Control ===${NC}\n"

log "Testing user cannot delete other user's document..."
if [ -n "$DOC_ID_ABHIJIT" ]; then
  RESPONSE=$(curl -s -X DELETE "$BASE_URL/documents/$DOC_ID_ABHIJIT" \
    -H "Authorization: Bearer $TOKEN_ABHIJIT")
  
  if echo "$RESPONSE" | grep -q '"message"'; then
    error "User could delete their own document (this is expected)"
  fi
else
  error "Cannot test access control - no document ID"
fi

# ============================================
# TEST SUMMARY
# ============================================
echo -e "\n${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║          Test Summary                  ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"

TOTAL=$((TESTS_PASSED + TESTS_FAILED))
echo -e "Total Tests: $TOTAL"
echo -e "${GREEN}Passed: $TESTS_PASSED${NC}"
if [ $TESTS_FAILED -gt 0 ]; then
  echo -e "${RED}Failed: $TESTS_FAILED${NC}"
else
  echo -e "${GREEN}Failed: $TESTS_FAILED${NC}"
fi

if [ $TESTS_FAILED -eq 0 ]; then
  echo -e "\n${GREEN}All tests passed! ✓${NC}\n"
  exit 0
else
  echo -e "\n${RED}Some tests failed.${NC}\n"
  exit 1
fi
