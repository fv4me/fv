# Family Vault - Private Cloud Document Management System

> A lightweight, secure, family-only document management system that works like a personal cloud vault for managing sensitive family documents.

## 🎯 Features

✅ **Multi-user Support** - 4 family members with distinct access  
✅ **Document Organization** - Multiple document types (Aadhar, PAN, Passport, License, etc)  
✅ **Secure Authentication** - JWT-based authentication with password hashing  
✅ **Role-based Access Control** - Admin and user roles with appropriate permissions  
✅ **Cloud Storage** - MinIO for S3-compatible object storage  
✅ **Database Backed** - PostgreSQL for metadata and audit logs  
✅ **File Management** - Upload, download, list, and delete documents  
✅ **Full-text Filtering** - Filter by document type and owner  
✅ **Audit Logging** - Track all operations for security  
✅ **Docker Ready** - Complete Docker Compose setup for easy deployment  

## 🚀 Quick Start

### Docker Compose (Recommended)

```bash
# Start all services
docker-compose up --build

# Wait for initialization (~30 seconds)
# You should see: "🚀 Family Vault Backend running on http://localhost:3001"
```

## 📝 API Endpoint Examples

### 1. Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"userTag":"someone","password":"someone123"}'
```

### 2. Upload Document
```bash
TOKEN="<from login>"
curl -X POST http://localhost:3001/api/documents/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@document.pdf" \
  -F "documentType=aadhar"
```

### 3. List Documents
```bash
TOKEN="<from login>"
curl -X GET http://localhost:3001/api/documents/list \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Download Document
```bash
TOKEN="<from login>"
DOC_ID="<from list>"
curl -X GET http://localhost:3001/api/documents/download/$DOC_ID \
  -H "Authorization: Bearer $TOKEN" \
  -o downloaded.pdf
```

### 5. Delete Document
```bash
TOKEN="<from login>"
DOC_ID="<from list>"
curl -X DELETE http://localhost:3001/api/documents/$DOC_ID \
  -H "Authorization: Bearer $TOKEN"
```

## 🔐 Default Credentials

| User | Password | Role |
|------|----------|------|
| abhijit | abhijit123 | User |
| j | j123 | User |
| aadi | aadi123 | User |
| someone | someone123 | Admin |

## 📚 Documentation

- [SETUP.md](SETUP.md) - Detailed installation guide
- [API_REFERENCE.md](API_REFERENCE.md) - Complete API documentation
- [cli_test.sh](cli_test.sh) - Test API with CLI
- [comprehensive_test.sh](comprehensive_test.sh) - Full test suite (40+ tests)

## 🛠️ Tech Stack

- **Backend**: Node.js + Express.js + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **File Storage**: MinIO (S3-compatible)
- **Authentication**: JWT + bcryptjs
- **Deployment**: Docker & Docker Compose

## 📂 Supported Document Types

- aadhar
- pan
- passport
- license
- birth_certificate
- marriage_certificate
- insurance
- property_deed
- will
- medical_record
- other

## 🔒 Security

- ✅ JWT-based authentication
- ✅ Password hashing with bcryptjs
- ✅ Role-based access control
- ✅ File type and size validation
- ✅ Audit logging for all operations
- ✅ CORS protection
- ✅ Helmet security headers

## 📊 Project Structure

```
family-vault/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── index.ts
│   ├── prisma/
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── SETUP.md
├── API_REFERENCE.md
├── cli_test.sh
├── comprehensive_test.sh
└── README.md
```

## 🧪 Testing

```bash
# Simple test
chmod +x cli_test.sh
./cli_test.sh

# Comprehensive test suite (40+ tests)
chmod +x comprehensive_test.sh
./comprehensive_test.sh
```

## 📈 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/verify` | Verify token |
| POST | `/api/documents/upload` | Upload document |
| GET | `/api/documents/list` | List documents |
| GET | `/api/documents/download/:id` | Download document |
| DELETE | `/api/documents/:id` | Delete document |
| GET | `/api/documents/stats` | Get statistics |

## 🎯 Architecture

```
Client (CLI/API)
    ↓
Express.js Backend
    ├→ PostgreSQL (Metadata)
    └→ MinIO (File Storage)
```

## 🚢 Deployment

### Docker Compose
```bash
docker-compose up --build
```

Services:
- **PostgreSQL** - Metadata storage (port 5432)
- **MinIO** - File storage (ports 9000, 9001)
- **Backend** - API server (port 3001)

### Cloud Deployment

Supports AWS, GCP, Azure, and self-hosted VPC. See [SETUP.md](SETUP.md) for details.

## 🔐 Checklist for Production

- [ ] Change default passwords
- [ ] Update JWT_SECRET to strong value
- [ ] Enable HTTPS (Nginx reverse proxy)
- [ ] Restrict CORS to trusted domains
- [ ] Enable database backups
- [ ] Configure firewall rules
- [ ] Monitor audit logs

## 🎯 Future Enhancements

- [ ] Web UI (React + Tailwind CSS)
- [ ] Document versioning
- [ ] Full-text search
- [ ] File encryption at rest
- [ ] Document sharing
- [ ] Email notifications
- [ ] Mobile app
- [ ] OCR integration
- [ ] 2FA support

## 📞 Support

For issues:
1. Check logs: `docker-compose logs backend`
2. Check health: `curl http://localhost:3001/health`
3. Review [SETUP.md](SETUP.md) and [API_REFERENCE.md](API_REFERENCE.md)

---

**Built with ❤️ for family security and privacy**

Version 1.0.0 | January 2, 2026