Node Modules Installation Guide for Family Vault

Since this is a TypeScript/Node.js project, you need to install dependencies:

```bash
cd backend
npm install
```

This will install all required packages listed in package.json:
- express - Web framework
- @prisma/client - Database ORM
- jsonwebtoken - JWT authentication
- minio - S3 client
- bcryptjs - Password hashing
- cors - Cross-origin requests
- helmet - Security headers
- multer - File upload handling
- dotenv - Environment variables
- typescript - TypeScript compiler
- tsx - TypeScript executor for development

npm will create a node_modules/ folder with ~1000+ sub-packages.

After installation, you can:
- Start development: npm run dev
- Generate Prisma client: npm run prisma:generate
- Run migrations: npm run prisma:migrate

The node_modules/ folder is git-ignored (see .gitignore).
