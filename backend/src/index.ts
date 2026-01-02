import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { initializeMinio } from './utils/minio';

import authRoutes from './routes/auth';
import documentRoutes from './routes/documents';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = parseInt(process.env.APP_PORT || '3001');

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Initialize database and seed data
async function initializeApp() {
  try {
    // Initialize MinIO
    await initializeMinio();
    console.log('✓ MinIO initialized');

    // Check and create users if they don't exist
    const familyMembers = [
      { tag: 'abhijit', isAdmin: false, password: 'abhijit123' },
      { tag: 'j', isAdmin: false, password: 'j123' },
      { tag: 'aadi', isAdmin: false, password: 'aadi123' },
      { tag: 'someone', isAdmin: true, password: 'someone123' }, // Admin user
    ];

    for (const member of familyMembers) {
      const existingUser = await prisma.user.findUnique({
        where: { tag: member.tag },
      });

      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(member.password, 10);
        await prisma.user.create({
          data: {
            tag: member.tag,
            password: hashedPassword,
            isAdmin: member.isAdmin,
          },
        });
        console.log(`✓ User created: ${member.tag}`);
      }
    }

    // Start server
    app.listen(PORT, () => {
      console.log(`\n🚀 Family Vault Backend running on http://localhost:${PORT}`);
      console.log('\n📝 Default credentials:');
      console.log('   abhijit / abhijit123');
      console.log('   j / j123');
      console.log('   aadi / aadi123');
      console.log('   someone / someone123 (admin)');
      console.log('\n📚 API Endpoints:');
      console.log('   POST   /api/auth/login - Login user');
      console.log('   GET    /api/auth/verify - Verify token');
      console.log('   POST   /api/documents/upload - Upload document');
      console.log('   GET    /api/documents/list - List documents');
      console.log('   GET    /api/documents/download/:id - Download document');
      console.log('   DELETE /api/documents/:id - Delete document');
      console.log('   GET    /api/documents/stats - Get statistics');
    });
  } catch (error) {
    console.error('Initialization error:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit();
});

initializeApp();
