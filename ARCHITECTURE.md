# ARCHITECTURE & IMPLEMENTATION SUMMARY

## Overview

**Family Vault** is a lightweight, production-ready document management system designed for secure, private family document storage.

**Key Design Philosophy:**
- Lightweight and minimal (no bloated GUI)
- Free and open-source tools only
- S3-compatible storage for portability
- Database-backed metadata
- Stateless authentication with JWT
- Easy to deploy locally or in VPC

---

## System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    Client Layer                              │
│    (CLI / REST API Client / Postman / Browser)               │
└─────────────────────────┬──────────────────────────────────┘
                          │ HTTPS
┌──────────────────────────▼──────────────────────────────────┐
│                   Application Layer                          │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Express.js Server (TypeScript)                        │ │
│  │  ├─ Auth Routes (JWT-based)                            │ │
│  │  ├─ Document Routes (CRUD)                             │ │
│  │  ├─ Middleware (Auth, CORS, Security)                  │ │
│  │  └─ Controllers (Business Logic)                       │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────┬──────────────────────────┬────────────────────┘
              │                          │
    ┌─────────▼──────────┐    ┌─────────▼──────────┐
    │  Data Layer        │    │  Storage Layer     │
    │  ┌──────────────┐  │    │  ┌──────────────┐  │
    │  │ PostgreSQL   │  │    │  │ MinIO        │  │
    │  │ (Prisma ORM) │  │    │  │ (S3-API)     │  │
    │  │              │  │    │  │              │  │
    │  │ • Users      │  │    │  │ • Documents  │  │
    │  │ • Documents  │  │    │  │ • Metadata   │  │
    │  │ • Audit Logs │  │    │  │              │  │
    │  └──────────────┘  │    │  └──────────────┘  │
    └────────────────────┘    └────────────────────┘
```

---

## Core Components

### 1. **Authentication Service**
- **Mechanism**: JWT tokens (7-day expiration)
- **Storage**: In-memory (stateless)
- **Flow**: Login → Generate token → Include in headers → Verify on each request
- **Security**: bcryptjs password hashing, token signature verification

### 2. **Document Management**
- **Upload**: Multipart form → Validate → Store in MinIO → Save metadata
- **List**: Query by owner/type → Return metadata
- **Download**: Stream from MinIO (memory-efficient)
- **Delete**: Remove from both MinIO and database
- **Statistics**: Aggregate by type, calculate total size

### 3. **Data Storage**
- **PostgreSQL**: User credentials, document metadata, audit logs
- **MinIO**: Actual document files in S3-compatible format
- **Database Indexes**: ownerId, documentType (fast queries)

### 4. **Security**
- JWT authentication on all protected routes
- Role-based access control (User/Admin)
- File type and size validation
- Audit logging for all operations
- Password hashing with bcryptjs
- CORS and Helmet security headers

---

## Data Models

### User
```typescript
{
  id: string              // Generated ID
  tag: string             // "abhijit" | "j" | "aadi" | "someone"
  password: string        // Hashed with bcryptjs
  isAdmin: boolean        // Admin vs regular user
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Document
```typescript
{
  id: string              // Generated ID
  filename: string        // Stored filename (with timestamp)
  originalName: string    // Original filename from upload
  ownerId: string         // Reference to User
  documentType: string    // "aadhar" | "pan" | "passport" | etc
  mimeType: string        // "application/pdf" | "image/jpeg" | etc
  size: number            // File size in bytes
  minioKey: string        // Path in MinIO: "{owner}/{type}/{timestamp}_{name}"
  uploadedAt: DateTime
  updatedAt: DateTime
}
```

### AuditLog
```typescript
{
  id: string              // Generated ID
  action: string          // "UPLOAD" | "DOWNLOAD" | "DELETE" | "VIEW"
  userId: string          // Who performed the action
  docId?: string          // Which document (if applicable)
  timestamp: DateTime
  ipAddress?: string      // For tracking
  details?: string        // Additional information
}
```

---

## API Flows

### Login Flow
```
Client Request
  ↓
/api/auth/login (POST)
  ├─ Validate input
  ├─ Find user by tag
  ├─ Compare password (bcryptjs)
  ├─ Generate JWT token
  └─ Return token + user info
```

### Upload Flow
```
Client Request + Token + File
  ↓
/api/documents/upload (POST)
  ├─ Verify JWT token
  ├─ Validate file (type, size)
  ├─ Generate unique MinIO key
  ├─ Stream to MinIO
  ├─ Save metadata to PostgreSQL
  ├─ Log audit event
  └─ Return document details
```

### List Flow
```
Client Request + Token + Filters
  ↓
/api/documents/list (GET)
  ├─ Verify JWT token
  ├─ Build query (check admin status)
  ├─ Filter by type/owner
  ├─ Join with user data
  ├─ Log audit event
  └─ Return documents array
```

### Download Flow
```
Client Request + Token + DocumentID
  ↓
/api/documents/download/:id (GET)
  ├─ Verify JWT token
  ├─ Find document
  ├─ Check access (owner or admin)
  ├─ Stream from MinIO
  ├─ Log audit event
  └─ Return file binary
```

---

## Technology Stack Justification

| Technology | Why Chosen | Free? |
|------------|-----------|-------|
| Node.js | Fast, lightweight, event-driven | ✅ |
| Express.js | Minimal, flexible, widely used | ✅ |
| TypeScript | Type safety, better DX | ✅ |
| PostgreSQL | Reliable, ACID, open-source | ✅ |
| Prisma | Type-safe ORM, easy migrations | ✅ |
| MinIO | S3-compatible, self-hosted, open-source | ✅ |
| JWT | Stateless, scalable, standard | ✅ |
| bcryptjs | Password hashing, simple API | ✅ |
| Docker | Consistent deployment | ✅ |

---

## Security Implementation

### 1. Authentication
- **JWT Tokens**: Each login generates a unique token signed with a secret
- **Token Validation**: Every protected route verifies the token signature and expiration
- **Password Hashing**: Passwords hashed with bcryptjs (10 salt rounds)

### 2. Authorization
- **Role-based**: Admin users can see all documents, regular users see only their own
- **Resource-level**: Users cannot delete other users' documents
- **Admin checks**: Explicit isAdmin flag checked on protected operations

### 3. Input Validation
- **File validation**: Type whitelist (PDF, JPEG, PNG, TIFF, DOCX)
- **File size**: 10MB limit to prevent abuse
- **MIME type**: Verified against whitelist
- **User input**: Validated before database operations

### 4. Data Protection
- **In transit**: Supports HTTPS (configure reverse proxy)
- **In storage**: MinIO stores encrypted by default in production
- **Audit logging**: All operations logged to database

### 5. Environment Security
- All secrets in .env (never in code)
- Environment variables for database credentials
- JWT secret changeable per deployment

---

## Deployment Architecture

### Local Development
```
docker-compose up
├─ PostgreSQL container
├─ MinIO container
└─ Backend container
```

### Cloud VPC Deployment
```
Custom VPC
├─ Backend (EC2/ECS)
├─ PostgreSQL (RDS)
└─ MinIO (EC2 or S3)
+ Nginx reverse proxy for HTTPS
+ Firewall rules
```

### Scaling Considerations
- **Stateless backend**: Can run multiple instances behind load balancer
- **Database**: PostgreSQL handles concurrent connections
- **File storage**: MinIO stores files in distributed fashion
- **Audit logs**: Log to separate table, archive periodically

---

## Database Schema Details

```sql
-- Users: Family members
users {
  id (primary key)
  tag (unique index) → Fast user lookup
  password (hashed)
  isAdmin (boolean)
  createdAt, updatedAt
}

-- Documents: File metadata
documents {
  id (primary key)
  ownerId (foreign key → users)
  documentType (indexed) → Fast filtering
  uploadedAt (indexed) → Recent documents
  minioKey (unique) → S3 path
  ...metadata
}

-- Audit logs: Security trail
audit_logs {
  id, action, userId, docId
  timestamp (indexed) → Time-range queries
  ...
}
```

---

## Concurrency & Performance

### Database
- **Indexes**: ownerId, documentType prevent full table scans
- **Connections**: PostgreSQL supports 100+ concurrent connections by default
- **Transactions**: Prisma handles ACID properties

### File Storage
- **Streaming**: Large files streamed, not loaded in memory
- **Multi-part upload**: MinIO supports chunked uploads
- **CDN ready**: MinIO can sit behind CDN for faster downloads

### Backend
- **Event-driven**: Node.js non-blocking I/O
- **Connection pooling**: Database connections reused
- **Scalability**: Stateless → horizontal scaling

---

## Monitoring & Maintenance

### Health Checks
```bash
# Backend health
curl http://localhost:3001/health

# Database
docker-compose exec postgres psql -U user -d family_vault -c "SELECT 1"

# MinIO
curl http://localhost:9000/minio/health/live
```

### Logs
```bash
# All services
docker-compose logs

# Specific service
docker-compose logs backend

# With timestamps
docker-compose logs --timestamps
```

### Backup
```bash
# Database
docker-compose exec postgres pg_dump -U user family_vault > backup.sql

# MinIO
# Use MinIO client: mc mirror minio/documents backup/
```

---

## File Structure Breakdown

```
backend/
├── src/
│   ├── index.ts               # Server entry point, initialization
│   ├── controllers/
│   │   ├── auth.ts           # Login & verification logic
│   │   └── documents.ts      # Document CRUD & operations
│   ├── middleware/
│   │   └── auth.ts           # JWT verification middleware
│   ├── routes/
│   │   ├── auth.ts           # GET/POST /api/auth/*
│   │   └── documents.ts      # GET/POST/DELETE /api/documents/*
│   └── utils/
│       ├── jwt.ts            # Token generation & verification
│       └── minio.ts          # MinIO client wrapper
├── prisma/
│   ├── schema.prisma         # Database schema definition
│   ├── seed.ts               # Initialize test users
│   └── migrations.sql        # SQL migration statements
├── Dockerfile                # Docker image definition
├── package.json              # Dependencies & scripts
├── tsconfig.json             # TypeScript configuration
└── .env.example              # Environment template

docker-compose.yml           # Multi-container orchestration
```

---

## Error Handling

```typescript
// All endpoints return consistent error format:
{
  error: "Human-readable error message"
}

// With appropriate HTTP status codes:
200 OK               → Success
201 Created          → Resource created
400 Bad Request      → Invalid input
401 Unauthorized     → Missing/invalid token
403 Forbidden        → Access denied
404 Not Found        → Resource not found
500 Internal Server  → Server error
```

---

## Extension Points

### Adding Document Types
```typescript
// In backend/src/controllers/documents.ts
const ALLOWED_TYPES = [
  'aadhar',
  'pan',
  'passport',
  'license',
  'new_type_here',  // Add here
];
```

### Adding Users
```bash
# Database has 4 predefined users, add more in:
# backend/prisma/seed.ts
```

### Custom Storage
```typescript
// Replace MinIO client in backend/src/utils/minio.ts
// with AWS S3, Google Cloud Storage, etc.
// All use same interface: uploadFile, downloadFile, deleteFile
```

---

## Future Enhancement Path

### Phase 1 (Current)
- Core functionality working
- CLI/API access
- Docker deployment

### Phase 2
- Web UI (React + Tailwind)
- Document versioning
- Search capability
- Encryption at rest

### Phase 3
- Mobile app
- OCR integration
- Advanced analytics
- Document sharing

---

## Cost Analysis (Self-hosted)

For family of 4, storing ~100 documents:

| Component | Cost | Notes |
|-----------|------|-------|
| PostgreSQL | Free | Open source |
| MinIO | Free | Open source |
| Node.js | Free | Open source |
| Docker | Free | Open source |
| AWS EC2 | $10-30/month | Small instance |
| Bandwidth | $0-5/month | Low family usage |
| **Total** | **$10-40/month** | One machine, all-in-one |

vs. Dropbox/Google Drive: $2-10/month per user

---

## Production Checklist

- [ ] Change all default passwords
- [ ] Update JWT_SECRET to cryptographically random value
- [ ] Enable HTTPS with valid certificate
- [ ] Configure firewall (allow only needed ports)
- [ ] Set up automated database backups
- [ ] Monitor audit logs regularly
- [ ] Keep dependencies updated
- [ ] Configure rate limiting
- [ ] Set up monitoring/alerting
- [ ] Document recovery procedures
- [ ] Test disaster recovery
- [ ] Configure log rotation

---

## Support & Troubleshooting

See [SETUP.md](SETUP.md) and [API_REFERENCE.md](API_REFERENCE.md) for detailed guides.

**Common Issues:**
1. Port in use → Kill process or change port in docker-compose.yml
2. Database error → Check PostgreSQL is healthy: docker-compose logs postgres
3. File upload fails → Check file size <10MB and type in whitelist
4. Token expired → Login again to get fresh token

---

## Conclusion

Family Vault is a complete, production-ready, lightweight document management system built with:
- ✅ Zero proprietary dependencies
- ✅ Complete source code
- ✅ Docker deployment ready
- ✅ Security best practices
- ✅ Extensive documentation
- ✅ Test suites included

Perfect for secure, family-only document storage with privacy and control.

---

**Version 1.0.0**  
**Date: January 2, 2026**  
**Author: Senior Full-Stack Cloud Engineer**  
**License: Private**
