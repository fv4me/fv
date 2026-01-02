#!/bin/bash

# Family Vault CLI Test Script
# This script demonstrates how to use the Family Vault API

BASE_URL="http://localhost:3001/api"
TOKEN=""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Family Vault CLI Test ===${NC}\n"

# Function to login
login() {
  local user_tag=$1
  local password=$2

  echo -e "${YELLOW}[*] Logging in as: $user_tag${NC}"
  
  response=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"userTag\": \"$user_tag\", \"password\": \"$password\"}")
  
  TOKEN=$(echo "$response" | grep -o '"token":"[^"]*' | cut -d'"' -f4)
  
  if [ -z "$TOKEN" ]; then
    echo -e "${RED}✗ Login failed${NC}"
    echo "Response: $response"
    return 1
  fi
  
  echo -e "${GREEN}✓ Login successful${NC}"
  echo -e "Token: ${YELLOW}${TOKEN:0:20}...${NC}\n"
  return 0
}

# Function to upload document
upload_document() {
  local file_path=$1
  local doc_type=$2
  
  if [ ! -f "$file_path" ]; then
    echo -e "${RED}✗ File not found: $file_path${NC}"
    return 1
  fi
  
  echo -e "${YELLOW}[*] Uploading document: $(basename $file_path)${NC}"
  echo -e "${YELLOW}    Type: $doc_type${NC}"
  
  response=$(curl -s -X POST "$BASE_URL/documents/upload" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$file_path" \
    -F "documentType=$doc_type")
  
  echo -e "${GREEN}✓ Upload response:${NC}"
  echo "$response" | jq . 2>/dev/null || echo "$response"
  echo ""
}

# Function to list documents
list_documents() {
  local doc_type=$1
  local owner_tag=$2
  
  echo -e "${YELLOW}[*] Listing documents${NC}"
  if [ ! -z "$doc_type" ]; then
    echo -e "${YELLOW}    Filter by type: $doc_type${NC}"
  fi
  if [ ! -z "$owner_tag" ]; then
    echo -e "${YELLOW}    Filter by owner: $owner_tag${NC}"
  fi
  
  url="$BASE_URL/documents/list"
  [ ! -z "$doc_type" ] && url="$url?documentType=$doc_type"
  [ ! -z "$owner_tag" ] && url="$url&ownerTag=$owner_tag" || url="$url?ownerTag=$owner_tag"
  
  response=$(curl -s -X GET "$url" \
    -H "Authorization: Bearer $TOKEN")
  
  echo -e "${GREEN}✓ Documents:${NC}"
  echo "$response" | jq . 2>/dev/null || echo "$response"
  echo ""
}

# Function to get statistics
get_stats() {
  echo -e "${YELLOW}[*] Getting document statistics${NC}"
  
  response=$(curl -s -X GET "$BASE_URL/documents/stats" \
    -H "Authorization: Bearer $TOKEN")
  
  echo -e "${GREEN}✓ Statistics:${NC}"
  echo "$response" | jq . 2>/dev/null || echo "$response"
  echo ""
}

# Function to download document
download_document() {
  local doc_id=$1
  local output_file=$2
  
  echo -e "${YELLOW}[*] Downloading document: $doc_id${NC}"
  echo -e "${YELLOW}    Saving to: $output_file${NC}"
  
  curl -s -X GET "$BASE_URL/documents/download/$doc_id" \
    -H "Authorization: Bearer $TOKEN" \
    -o "$output_file"
  
  if [ -f "$output_file" ]; then
    echo -e "${GREEN}✓ Downloaded successfully${NC}\n"
  else
    echo -e "${RED}✗ Download failed${NC}\n"
  fi
}

# Function to delete document
delete_document() {
  local doc_id=$1
  
  echo -e "${YELLOW}[*] Deleting document: $doc_id${NC}"
  
  response=$(curl -s -X DELETE "$BASE_URL/documents/$doc_id" \
    -H "Authorization: Bearer $TOKEN")
  
  echo -e "${GREEN}✓ Delete response:${NC}"
  echo "$response" | jq . 2>/dev/null || echo "$response"
  echo ""
}

# ============================================
# DEMO WORKFLOW
# ============================================

echo -e "${BLUE}--- Authentication Test ---${NC}\n"
login "someone" "someone123" || exit 1

echo -e "${BLUE}--- Create Test Documents ---${NC}\n"

# Create test files
echo "This is a sample Aadhar document" > /tmp/sample_aadhar.txt
echo "This is a sample PAN document" > /tmp/sample_pan.txt

echo -e "${BLUE}--- Upload Documents ---${NC}\n"
upload_document "/tmp/sample_aadhar.txt" "aadhar"
upload_document "/tmp/sample_pan.txt" "pan"

echo -e "${BLUE}--- List All Documents ---${NC}\n"
list_documents

echo -e "${BLUE}--- Get Statistics ---${NC}\n"
get_stats

echo -e "${BLUE}--- Test Different User ---${NC}\n"
login "abhijit" "abhijit123" || exit 1

echo -e "${BLUE}--- List Documents (Different User) ---${NC}\n"
list_documents

echo -e "${BLUE}--- Admin User Test ---${NC}\n"
login "someone" "someone123" || exit 1

echo -e "${BLUE}--- List All Users' Documents (Admin) ---${NC}\n"
list_documents "" "abhijit"

echo -e "${GREEN}=== Test Complete ===${NC}\n"
echo "Tip: Extract document ID from the list output and use download_document or delete_document functions"
echo "Example: download_document 'doc_id_here' '/tmp/downloaded_file.txt'"
