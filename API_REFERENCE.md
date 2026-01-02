# API Documentation & Architecture

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Applications                       │
│                (CLI, Postman, Web Browser)                   │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS/HTTP
┌─────────────────────────▼────────────────────────────────────┐
│                    Express.js Backend                        │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Routes                                              │   │
│  │  ├─ POST   /api/auth/login                           │   │
│  │  ├─ GET    /api/auth/verify                          │   │
│  │  ├─ POST   /api/documents/upload                     │   │
│  │  ├─ GET    /api/documents/list                       │   │
│  │  ├─ GET    /api/documents/download/:id              │   │
│  │  ├─ DELETE /api/documents/:id                        │   │
│  │  └─ GET    /api/documents/stats                      │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Middleware                                          │   │
│  │  ├─ JWT Authentication                               │   │
│  │  ├─ CORS                                              │   │
│  │  ├─ Helmet Security                                  │   │
│  │  └─ Body Parser                                      │   │
│  └──────────────────────────────────────────────────────┘   │
└──────────┬──────────────────────────────────┬─────────────────┘
           │                                  │
    ┌──────▼──────┐              ┌──────────▼───────┐
    │ PostgreSQL  │              │   MinIO (S3)     │
    │ Database    │              │   Object Store   │
    │             │              │                  │
    │ • Users     │              │ • Documents      │
    │ • Documents │              │ • Metadata       │
    │ • Audit Log │              │                  │
    └─────────────┘              └──────────────────┘
```

## Data Flow

### Upload Flow
```
Client
  │
  ├─ Sends file + metadata
  │
  ▼
Express Multer
  │
  ├─ Validates file (size, type)
  │
  ▼
MinIO Upload
  │
  ├─ Stores file in object storage
  │
  ▼
PostgreSQL Save
  │
  ├─ Stores metadata + reference
  │
  ▼
Return Success
```

### Download Flow
```
Client + Token
  │
  ├─ Request document
  │
  ▼
JWT Verification
  │
  ├─ Verify token is valid
  │
  ▼
Access Control Check
  │
  ├─ Verify user owns document or is admin
  │
  ▼
MinIO Download
  │
  ├─ Stream file from object storage
  │
  ▼
Return File Stream
```

## Authentication Flow

```
1. Client sends credentials
   POST /api/auth/login
   { "userTag": "someone", "password": "someone123" }

2. Server validates credentials
   - Hash password
   - Compare with stored hash
   - User exists?

3. Generate JWT Token
   Header: {
     "alg": "HS256",
     "typ": "JWT"
   }
   Payload: {
     "userId": "...",
     "userTag": "someone",
     "isAdmin": true,
     "iat": 1704211200,
     "exp": 1704816000
   }
   Signature: HMACSHA256(base64UrlEncode(header) + "." + base64UrlEncode(payload), secret)

4. Return token to client
   { "token": "eyJhbGc...", "user": {...} }

5. Client includes token in headers
   Authorization: Bearer eyJhbGc...

6. Server verifies token on each request
   - Check signature
   - Check expiration
   - Extract userId, userTag, isAdmin

7. Grant or deny access based on verification
```

---

## Complete API Reference

### Authentication Endpoints

#### 1. Login

Login to the system and get a JWT token.

```
POST /api/auth/login
Content-Type: application/json

Request Body:
{
  "userTag": "someone",
  "password": "someone123"
}

Response (200 OK):
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbHIzODRsd2cwMDAwMHZldzAwMDAwMDAwIiwidXNlclRhZyI6InNvbWVvbmUiLCJpc0FkbWluIjp0cnVlLCJpYXQiOjE3MDQxNjM4NDcsImV4cCI6MTcwNDc2ODY0N30.ABC123...",
  "user": {
    "id": "clr384lw40000vew000000000",
    "tag": "someone",
    "isAdmin": true
  }
}

Error (401 Unauthorized):
{
  "error": "Invalid credentials"
}

Error (400 Bad Request):
{
  "error": "userTag and password required"
}
```

**Example:**
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "userTag": "someone",
    "password": "someone123"
  }'
```

---

#### 2. Verify Token

Verify that a token is valid and get user information.

```
GET /api/auth/verify
Authorization: Bearer <token>

Response (200 OK):
{
  "valid": true,
  "user": {
    "userId": "clr384lw40000vew000000000",
    "userTag": "someone",
    "isAdmin": true
  }
}

Error (401 Unauthorized):
{
  "error": "Invalid or expired token"
}

Error (401 Unauthorized):
{
  "error": "No token provided"
}
```

**Example:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X GET http://localhost:3001/api/auth/verify \
  -H "Authorization: Bearer $TOKEN"
```

---

### Document Endpoints

#### 3. Upload Document

Upload a document to the vault.

```
POST /api/documents/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Fields:
- file: <binary file data>
- documentType: aadhar|pan|passport|license|birth_certificate|
                marriage_certificate|insurance|property_deed|
                will|medical_record|other

Constraints:
- Max file size: 10MB
- Allowed MIME types:
  - application/pdf
  - image/jpeg
  - image/png
  - image/tiff
  - application/msword
  - application/vnd.openxmlformats-officedocument.wordprocessingml.document

Response (201 Created):
{
  "message": "Document uploaded successfully",
  "document": {
    "id": "clr3899m50001vew012345678",
    "filename": "1704163847123_aadhar.pdf",
    "originalName": "aadhar.pdf",
    "ownerId": "clr384lw40000vew000000000",
    "documentType": "aadhar",
    "mimeType": "application/pdf",
    "size": 2048576,
    "minioKey": "someone/aadhar/1704163847123_aadhar.pdf",
    "uploadedAt": "2024-01-02T15:30:47.123Z",
    "updatedAt": "2024-01-02T15:30:47.123Z"
  }
}

Error (400 Bad Request):
{
  "error": "File size exceeds 10MB limit"
}

Error (400 Bad Request):
{
  "error": "Invalid file type. Allowed: ..."
}

Error (401 Unauthorized):
{
  "error": "No token provided"
}
```

**Example:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X POST http://localhost:3001/api/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/aadhar.pdf" \
  -F "documentType=aadhar"
```

---

#### 4. List Documents

List documents with optional filtering.

```
GET /api/documents/list[?documentType=aadhar][&ownerTag=someone]
Authorization: Bearer <token>

Query Parameters (optional):
- documentType: Filter by document type (aadhar, pan, etc)
- ownerTag: Filter by owner (admin only, otherwise ignored)

Response (200 OK):
{
  "count": 3,
  "documents": [
    {
      "id": "clr3899m50001vew012345678",
      "filename": "1704163847123_aadhar.pdf",
      "originalName": "aadhar.pdf",
      "ownerId": "clr384lw40000vew000000000",
      "documentType": "aadhar",
      "mimeType": "application/pdf",
      "size": 2048576,
      "minioKey": "someone/aadhar/1704163847123_aadhar.pdf",
      "uploadedAt": "2024-01-02T15:30:47.123Z",
      "updatedAt": "2024-01-02T15:30:47.123Z",
      "owner": {
        "id": "clr384lw40000vew000000000",
        "tag": "someone"
      }
    },
    ...
  ]
}

Error (401 Unauthorized):
{
  "error": "No token provided"
}
```

**Examples:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# List all own documents
curl -X GET http://localhost:3001/api/documents/list \
  -H "Authorization: Bearer $TOKEN"

# Filter by type
curl -X GET "http://localhost:3001/api/documents/list?documentType=aadhar" \
  -H "Authorization: Bearer $TOKEN"

# Admin: Filter by owner
curl -X GET "http://localhost:3001/api/documents/list?ownerTag=abhijit" \
  -H "Authorization: Bearer $TOKEN"

# Admin: Multiple filters
curl -X GET "http://localhost:3001/api/documents/list?documentType=pan&ownerTag=j" \
  -H "Authorization: Bearer $TOKEN"
```

---

#### 5. Download Document

Download a document file.

```
GET /api/documents/download/:documentId
Authorization: Bearer <token>

URL Parameters:
- documentId: ID of the document to download

Response (200 OK):
<binary file content>

Response Headers:
Content-Disposition: attachment; filename="aadhar.pdf"
Content-Type: application/pdf

Error (404 Not Found):
{
  "error": "Document not found"
}

Error (403 Forbidden):
{
  "error": "Access denied"
}

Error (401 Unauthorized):
{
  "error": "No token provided"
}
```

**Example:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
DOC_ID="clr3899m50001vew012345678"

curl -X GET "http://localhost:3001/api/documents/download/$DOC_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -o downloaded_file.pdf
```

---

#### 6. Delete Document

Delete a document (own or any as admin).

```
DELETE /api/documents/:documentId
Authorization: Bearer <token>

URL Parameters:
- documentId: ID of the document to delete

Response (200 OK):
{
  "message": "Document deleted successfully"
}

Error (404 Not Found):
{
  "error": "Document not found"
}

Error (403 Forbidden):
{
  "error": "Access denied"
}

Error (401 Unauthorized):
{
  "error": "No token provided"
}
```

**Example:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
DOC_ID="clr3899m50001vew012345678"

curl -X DELETE "http://localhost:3001/api/documents/$DOC_ID" \
  -H "Authorization: Bearer $TOKEN"
```

---

#### 7. Get Statistics

Get document statistics.

```
GET /api/documents/stats
Authorization: Bearer <token>

Response (200 OK):
{
  "byType": [
    {
      "documentType": "aadhar",
      "_count": 2
    },
    {
      "documentType": "pan",
      "_count": 1
    },
    {
      "documentType": "passport",
      "_count": 1
    }
  ],
  "totalSize": 10485760
}

Error (401 Unauthorized):
{
  "error": "No token provided"
}
```

Notes:
- Non-admin users see only their own statistics
- Admin users see all statistics
- totalSize is in bytes
- _count shows number of documents per type

**Example:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X GET http://localhost:3001/api/documents/stats \
  -H "Authorization: Bearer $TOKEN"
```

---

## Error Handling

All errors return appropriate HTTP status codes and JSON responses:

```
200 OK              - Request successful
201 Created         - Resource created successfully
400 Bad Request     - Invalid input or constraints violated
401 Unauthorized    - Missing or invalid token
403 Forbidden       - Access denied (permission issue)
404 Not Found       - Resource doesn't exist
500 Internal Error  - Server error
```

Standard error format:
```json
{
  "error": "Human-readable error message"
}
```

---

## Authorization Rules

| Action | User | Admin | Notes |
|--------|------|-------|-------|
| Login | ✓ | ✓ | Anyone with credentials |
| Upload own doc | ✓ | ✓ | To own account |
| View own docs | ✓ | ✓ | Sees only own documents |
| View all docs | ✗ | ✓ | Can see all family docs |
| Download own doc | ✓ | ✓ | Own documents only |
| Download any doc | ✗ | ✓ | Any document |
| Delete own doc | ✓ | ✓ | Own documents only |
| Delete any doc | ✗ | ✓ | Any document |
| View stats | ✓ | ✓ | Own / All stats |

---

## Rate Limiting

Currently not implemented. Can be added:
```javascript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

---

## CORS Configuration

Current CORS allows:
- All origins (can be restricted)
- All methods (GET, POST, PUT, DELETE)
- All headers

To restrict in production:
```javascript
const cors = require('cors');

app.use(cors({
  origin: ['https://yourdomain.com', 'https://app.yourdomain.com'],
  credentials: true
}));
```

---

## Testing Workflow

### Complete Test Scenario

```bash
#!/bin/bash

# 1. Login
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"userTag":"someone","password":"someone123"}' \
  | jq -r '.token')

echo "Token: $TOKEN"

# 2. Create test file
echo "Sample document content" > test.txt

# 3. Upload
DOC_ID=$(curl -s -X POST http://localhost:3001/api/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@test.txt" \
  -F "documentType=aadhar" \
  | jq -r '.document.id')

echo "Document ID: $DOC_ID"

# 4. List
curl -s -X GET http://localhost:3001/api/documents/list \
  -H "Authorization: Bearer $TOKEN" | jq .

# 5. Stats
curl -s -X GET http://localhost:3001/api/documents/stats \
  -H "Authorization: Bearer $TOKEN" | jq .

# 6. Download
curl -s -X GET http://localhost:3001/api/documents/download/$DOC_ID \
  -H "Authorization: Bearer $TOKEN" \
  -o downloaded.txt

# 7. Delete
curl -s -X DELETE http://localhost:3001/api/documents/$DOC_ID \
  -H "Authorization: Bearer $TOKEN" | jq .
```

---

**Version:** 1.0.0
**Last Updated:** January 2, 2026
