# Family Vault - Complete Setup Guide

## Quick Start (Docker Compose)

### Prerequisites
- Docker and Docker Compose installed
- Git

### 1. Start Services

```bash
# From project root
docker-compose up --build

# Wait for all services to be healthy
# You should see:
# ✓ MinIO initialized
# ✓ User created: abhijit
# ✓ User created: j
# ✓ User created: aadi
# ✓ User created: someone
# 🚀 Family Vault Backend running on http://localhost:3001
```

### 2. Test the API

In a new terminal:

```bash
# Login as admin user
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"userTag": "someone", "password": "someone123"}'

# Response:
# {
#   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": {
#     "id": "...",
#     "tag": "someone",
#     "isAdmin": true
#   }
# }
```

### 3. Use the CLI Test Script

```bash
chmod +x cli_test.sh
./cli_test.sh
```

This will:
- Login as different users
- Upload sample documents
- List documents
- Show statistics
- Demonstrate filtering

---

## Manual Testing Steps

### Step 1: Login

```bash
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"userTag": "someone", "password": "someone123"}' | jq -r '.token')

echo "Token: $TOKEN"
```

### Step 2: Upload a Document

```bash
# Create a test document
echo "Sample Aadhar document" > /tmp/test_aadhar.txt

# Upload it
curl -X POST http://localhost:3001/api/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/tmp/test_aadhar.txt" \
  -F "documentType=aadhar" | jq .
```

### Step 3: List Documents

```bash
curl -X GET http://localhost:3001/api/documents/list \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### Step 4: Get Statistics

```bash
curl -X GET http://localhost:3001/api/documents/stats \
  -H "Authorization: Bearer $TOKEN" | jq .
```

### Step 5: Download Document

```bash
# Get document ID from list
DOC_ID="<from list output>"

curl -X GET http://localhost:3001/api/documents/download/$DOC_ID \
  -H "Authorization: Bearer $TOKEN" \
  -o /tmp/downloaded_file.txt
```

### Step 6: Delete Document

```bash
DOC_ID="<from list output>"

curl -X DELETE http://localhost:3001/api/documents/$DOC_ID \
  -H "Authorization: Bearer $TOKEN" | jq .
```

---

## Local Setup (Without Docker)

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- MinIO server running

### 1. Setup PostgreSQL

```bash
# Using Docker (optional)
docker run -d \
  -e POSTGRES_USER=user \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=family_vault \
  -p 5432:5432 \
  postgres:16-alpine

# Or use existing PostgreSQL installation
# Create database manually
```

### 2. Setup MinIO

```bash
# Using Docker (optional)
docker run -d \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin \
  -p 9000:9000 \
  -p 9001:9001 \
  minio/minio:latest \
  minio server /minio_data --console-address ":9001"

# Or download MinIO binary from: https://min.io/download
```

### 3. Setup Backend

```bash
cd backend

# Copy .env file
cp .env.example .env

# Edit .env with your settings
# nano .env

# Install dependencies
npm install

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database (creates users)
npm run seed

# Start development server
npm run dev

# Or build and start
npm run build
npm start
```

Backend will be available at `http://localhost:3001`

---

## Project Structure

```
family-vault/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── auth.ts          # Authentication logic
│   │   │   └── documents.ts     # Document operations
│   │   ├── middleware/
│   │   │   └── auth.ts          # JWT verification
│   │   ├── routes/
│   │   │   ├── auth.ts          # Auth endpoints
│   │   │   └── documents.ts     # Document endpoints
│   │   ├── utils/
│   │   │   ├── jwt.ts           # JWT utilities
│   │   │   └── minio.ts         # MinIO client
│   │   └── index.ts             # Main server file
│   ├── prisma/
│   │   ├── schema.prisma        # Database schema
│   │   └── seed.ts              # Seed script
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── docker-compose.yml
├── cli_test.sh
└── setup.md (this file)
```

---

## Default Users

| Tag | Password | Role |
|-----|----------|------|
| abhijit | abhijit123 | User |
| j | j123 | User |
| aadi | aadi123 | User |
| someone | someone123 | Admin |

⚠️ **Change these passwords in production!**

---

## API Endpoints

### Authentication

**Login**
```
POST /api/auth/login
Content-Type: application/json

{
  "userTag": "someone",
  "password": "someone123"
}

Response:
{
  "token": "...",
  "user": {
    "id": "...",
    "tag": "someone",
    "isAdmin": true
  }
}
```

**Verify Token**
```
GET /api/auth/verify
Authorization: Bearer <token>

Response:
{
  "valid": true,
  "user": {
    "userId": "...",
    "userTag": "someone",
    "isAdmin": true
  }
}
```

### Documents

**Upload Document**
```
POST /api/documents/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

Fields:
- file: <binary file>
- documentType: aadhar|pan|passport|license|birth_certificate|etc

Response:
{
  "message": "Document uploaded successfully",
  "document": {
    "id": "...",
    "filename": "...",
    "originalName": "...",
    "documentType": "aadhar",
    "size": 1024,
    "uploadedAt": "2024-01-02T...",
    "owner": {
      "id": "...",
      "tag": "someone"
    }
  }
}
```

**List Documents**
```
GET /api/documents/list[?documentType=aadhar&ownerTag=someone]
Authorization: Bearer <token>

Response:
{
  "count": 5,
  "documents": [...]
}
```

**Get Statistics**
```
GET /api/documents/stats
Authorization: Bearer <token>

Response:
{
  "byType": [
    {
      "documentType": "aadhar",
      "_count": 2
    }
  ],
  "totalSize": 10240
}
```

**Download Document**
```
GET /api/documents/download/:documentId
Authorization: Bearer <token>

Response: Binary file
```

**Delete Document**
```
DELETE /api/documents/:documentId
Authorization: Bearer <token>

Response:
{
  "message": "Document deleted successfully"
}
```

---

## Security Features

✅ **JWT-based authentication** - Stateless, scalable
✅ **Role-based access control** - User and Admin roles
✅ **Password hashing** - bcryptjs with salt
✅ **File validation** - MIME type and size checks
✅ **Access control** - Users can only delete their own docs
✅ **Audit logging** - Track all operations
✅ **Environment variables** - Secrets never in code
✅ **CORS enabled** - Secure cross-origin requests
✅ **Helmet security headers** - XSS, CSRF protection

---

## Database Schema

### Users Table
- id: String (primary key)
- tag: String (unique) - abhijit, j, aadi, someone
- password: String (hashed)
- isAdmin: Boolean
- createdAt: DateTime
- updatedAt: DateTime

### Documents Table
- id: String (primary key)
- filename: String
- originalName: String
- ownerId: String (foreign key → Users)
- documentType: String - aadhar, pan, etc
- mimeType: String
- size: Integer
- minioKey: String (unique) - S3 path
- uploadedAt: DateTime
- updatedAt: DateTime

### Audit Logs Table
- id: String (primary key)
- action: String - UPLOAD, DOWNLOAD, DELETE, VIEW
- userId: String
- docId: String (nullable)
- timestamp: DateTime
- ipAddress: String (nullable)
- details: String (nullable)

---

## Troubleshooting

### Port Already in Use

```bash
# Find process using port 3001
lsof -i :3001

# Kill it
kill -9 <PID>
```

### PostgreSQL Connection Error

```bash
# Check if PostgreSQL is running
psql -U user -d family_vault -c "SELECT 1"

# If using Docker, verify container
docker ps | grep postgres
```

### MinIO Connection Error

```bash
# Check MinIO is running
curl http://localhost:9000/minio/health/live

# If using Docker, verify container
docker ps | grep minio

# Access MinIO console: http://localhost:9001
# Credentials: minioadmin / minioadmin
```

### Token Expired Error

- Tokens expire after 7 days (configurable via JWT_EXPIRES_IN)
- Simply login again to get a new token

---

## Environment Variables

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/family_vault?schema=public"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"

# MinIO
MINIO_ENDPOINT="localhost"
MINIO_PORT="9000"
MINIO_ROOT_USER="minioadmin"
MINIO_ROOT_PASSWORD="minioadmin"
MINIO_USE_SSL="false"
MINIO_BUCKET="documents"

# App
APP_PORT="3001"
NODE_ENV="development"
```

---

## Future Enhancements

1. **Document Versioning** - Keep history of document changes
2. **OCR Integration** - Auto-extract text from documents
3. **Full-text Search** - Search within document content
4. **File Encryption** - Encrypt at rest with user-specific keys
5. **Sharing** - Share documents with specific family members
6. **Notifications** - Alert when new documents are uploaded
7. **Mobile App** - React Native or Flutter
8. **Web UI** - React frontend with Tailwind CSS
9. **Backup** - Automated backups to external storage
10. **2FA** - Two-factor authentication

---

## Deployment

### AWS EC2
1. Launch Ubuntu instance
2. Install Docker and Docker Compose
3. Clone repo
4. Update environment variables for AWS RDS and S3
5. Run `docker-compose up -d`

### GCP/Azure
- Similar steps with managed database services
- Update connection strings

### Self-hosted VPC
- Use provided Docker Compose setup
- Add Nginx reverse proxy for HTTPS
- Configure firewall rules

---

## Support

For issues or questions:
1. Check logs: `docker-compose logs backend`
2. Check database: `docker exec family-vault-postgres-1 psql -U user -d family_vault`
3. Check MinIO: Visit http://localhost:9001

---

**Last Updated:** January 2, 2026
**Version:** 1.0.0
