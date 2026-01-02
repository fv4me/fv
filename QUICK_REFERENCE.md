# QUICK REFERENCE GUIDE

## 🚀 Quick Start (30 seconds)

```bash
docker-compose up --build
# Wait for "🚀 Family Vault Backend running on http://localhost:3001"
```

## 🔐 Default Login

```bash
User: someone | Password: someone123 (Admin)
User: abhijit | Password: abhijit123 (User)
User: j       | Password: j123 (User)
User: aadi    | Password: aadi123 (User)
```

## 📝 5-Minute API Test

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"userTag":"someone","password":"someone123"}' | jq -r '.token')

# 2. Upload document
curl -X POST http://localhost:3001/api/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@yourfile.pdf" \
  -F "documentType=aadhar"

# 3. List documents
curl -X GET http://localhost:3001/api/documents/list \
  -H "Authorization: Bearer $TOKEN"

# 4. Get statistics
curl -X GET http://localhost:3001/api/documents/stats \
  -H "Authorization: Bearer $TOKEN"

# 5. Download document
DOC_ID="<from list>"
curl -X GET http://localhost:3001/api/documents/download/$DOC_ID \
  -H "Authorization: Bearer $TOKEN" -o file.pdf

# 6. Delete document
curl -X DELETE http://localhost:3001/api/documents/$DOC_ID \
  -H "Authorization: Bearer $TOKEN"
```

## 📂 File Constraints

| Property | Limit | Allowed Values |
|----------|-------|----------------|
| File Size | 10 MB | Any size ≤ 10MB |
| File Types | PDF, Images, Docs | .pdf, .jpg, .png, .tiff, .doc, .docx |
| Document Types | 11 types | aadhar, pan, passport, license, birth_certificate, marriage_certificate, insurance, property_deed, will, medical_record, other |

## 🔧 Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f backend

# Reset everything
docker-compose down -v

# Access database
docker-compose exec postgres psql -U user -d family_vault

# Access MinIO console
# http://localhost:9001 (minioadmin / minioadmin)
```

## 📊 Status Endpoints

```bash
# Health check
curl http://localhost:3001/health

# Token verify
curl -X GET http://localhost:3001/api/auth/verify \
  -H "Authorization: Bearer $TOKEN"
```

## 🧪 Run Tests

```bash
# Simple test
chmod +x cli_test.sh
./cli_test.sh

# Comprehensive test (40+ tests)
chmod +x comprehensive_test.sh
./comprehensive_test.sh
```

## 📚 Documentation

| File | Purpose |
|------|---------|
| README.md | Overview & features |
| SETUP.md | Detailed installation |
| API_REFERENCE.md | Complete API docs |
| ARCHITECTURE.md | System design |
| quickstart.sh | Automated setup |
| cli_test.sh | Simple tests |
| comprehensive_test.sh | Full test suite |

## 🛑 Troubleshooting

| Issue | Solution |
|-------|----------|
| Port 3001 in use | `lsof -i :3001` then `kill -9 <PID>` |
| DB connection failed | Check postgres: `docker-compose logs postgres` |
| Upload fails | File > 10MB or unsupported type |
| Token expired | Login again for fresh token |
| MinIO down | Check: `curl http://localhost:9000/minio/health/live` |

## 🔒 Security

- ✅ JWT authentication (7-day expiration)
- ✅ Password hashing with bcryptjs
- ✅ Role-based access control
- ✅ File validation (type & size)
- ✅ Audit logging
- ✅ CORS protection
- ✅ Helmet security headers

## 🎯 Users

| Tag | Features |
|-----|----------|
| Admin (someone) | View/download all docs, delete any doc |
| User (abhijit/j/aadi) | View/download own docs only, delete own docs |

## 📦 Technology Stack

```
Frontend:  REST API / CLI
Backend:   Node.js + Express + TypeScript
Database:  PostgreSQL + Prisma ORM
Storage:   MinIO (S3-compatible)
Auth:      JWT + bcryptjs
Docker:    Multi-container deployment
```

## 💾 Data Models

**User**
- tag: string (unique identifier)
- password: string (hashed)
- isAdmin: boolean

**Document**
- id: string (unique identifier)
- filename: string (original filename)
- documentType: string (aadhar, pan, etc)
- ownerId: string (reference to user)
- size: int (in bytes)
- uploadedAt: datetime

**AuditLog**
- action: string (UPLOAD, DOWNLOAD, DELETE, VIEW)
- userId: string (who)
- docId: string (which document)
- timestamp: datetime

## 🚀 Production Deployment

### Docker Compose (Recommended)
```bash
docker-compose up -d
```

### AWS EC2
```bash
# Launch Ubuntu 20.04 instance
ssh ec2-user@instance
sudo apt update && sudo apt install docker.io docker-compose
git clone <repo>
cd family-vault
docker-compose up -d
```

### Configure HTTPS
```bash
# Add Nginx reverse proxy with Let's Encrypt
# Then access via https://yourdomain.com
```

## 📈 Performance

- Database indexed on ownerId, documentType
- File streaming (no in-memory buffering)
- Horizontal scaling ready (stateless backend)
- MinIO supports distributed storage

## 🔐 Production Checklist

- [ ] Change all default passwords
- [ ] Update JWT_SECRET
- [ ] Enable HTTPS
- [ ] Configure firewall
- [ ] Enable database backups
- [ ] Monitor audit logs
- [ ] Setup log rotation

## 💬 Support

1. Check logs: `docker-compose logs backend`
2. Verify services: `docker-compose ps`
3. Test API: `curl http://localhost:3001/health`
4. Review docs: See documentation files

---

**Family Vault v1.0.0**  
Lightweight Family Document Management System  
Built for security, privacy, and peace of mind
