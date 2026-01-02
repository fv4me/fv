import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { uploadFile, downloadFile, deleteFile } from '../utils/minio';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

// Allowed document types
const ALLOWED_TYPES = [
  'aadhar',
  'pan',
  'passport',
  'license',
  'birth_certificate',
  'marriage_certificate',
  'insurance',
  'property_deed',
  'will',
  'medical_record',
  'other',
];

// Allowed MIME types
const ALLOWED_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/tiff',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export async function uploadDocument(req: Request, res: Response) {
  try {
    const { documentType } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    if (!documentType || !ALLOWED_TYPES.includes(documentType)) {
      return res.status(400).json({
        error: `Invalid document type. Allowed: ${ALLOWED_TYPES.join(', ')}`,
      });
    }

    if (!ALLOWED_MIMES.includes(file.mimetype)) {
      return res.status(400).json({
        error: `Invalid file type. Allowed: ${ALLOWED_MIMES.join(', ')}`,
      });
    }

    if (file.size > 10 * 1024 * 1024) {
      // 10MB limit
      return res.status(400).json({ error: 'File size exceeds 10MB limit' });
    }

    const fileBuffer = fs.readFileSync(file.path);
    const userId = req.user!.userId;
    const timestamp = Date.now();
    const minioKey = `${req.user!.userTag}/${documentType}/${timestamp}_${file.originalname}`;

    // Upload to MinIO
    await uploadFile(minioKey, fileBuffer as any, fileBuffer.length, file.mimetype);

    // Save metadata to database
    const document = await prisma.document.create({
      data: {
        filename: `${timestamp}_${file.originalname}`,
        originalName: file.originalname,
        ownerId: userId,
        documentType,
        mimeType: file.mimetype,
        size: file.size,
        minioKey,
      },
    });

    // Cleanup temp file
    fs.unlinkSync(file.path);

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'UPLOAD',
        userId,
        docId: document.id,
      },
    });

    res.status(201).json({
      message: 'Document uploaded successfully',
      document,
    });
  } catch (error) {
    console.error('Upload error:', error);
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function listDocuments(req: Request, res: Response) {
  try {
    const { documentType, ownerTag } = req.query;
    const userId = req.user!.userId;
    const userTag = req.user!.userTag;
    const isAdmin = req.user!.isAdmin;

    const filters: any = {};

    // Non-admin users can only see their own documents
    if (!isAdmin) {
      filters.ownerId = userId;
    } else if (ownerTag) {
      // Admin can filter by owner tag
      const ownerUser = await prisma.user.findUnique({
        where: { tag: ownerTag as string },
      });
      if (ownerUser) {
        filters.ownerId = ownerUser.id;
      }
    }

    if (documentType) {
      filters.documentType = documentType;
    }

    const documents = await prisma.document.findMany({
      where: filters,
      include: {
        owner: {
          select: {
            tag: true,
            id: true,
          },
        },
      },
      orderBy: {
        uploadedAt: 'desc',
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'VIEW',
        userId,
      },
    });

    res.json({
      count: documents.length,
      documents,
    });
  } catch (error) {
    console.error('List error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function downloadDocument(req: Request, res: Response) {
  try {
    const { documentId } = req.params;
    const userId = req.user!.userId;
    const isAdmin = req.user!.isAdmin;

    const document = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        owner: {
          select: {
            tag: true,
            id: true,
          },
        },
      },
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check permissions (owner or admin)
    if (!isAdmin && document.ownerId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Download from MinIO
    const fileStream = await downloadFile(document.minioKey);

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'DOWNLOAD',
        userId,
        docId: documentId,
      },
    });

    res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);
    res.setHeader('Content-Type', document.mimeType);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteDocument(req: Request, res: Response) {
  try {
    const { documentId } = req.params;
    const userId = req.user!.userId;
    const isAdmin = req.user!.isAdmin;

    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Check permissions (owner or admin)
    if (!isAdmin && document.ownerId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Delete from MinIO
    await deleteFile(document.minioKey);

    // Delete from database
    await prisma.document.delete({
      where: { id: documentId },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'DELETE',
        userId,
        docId: documentId,
      },
    });

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getDocumentStats(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;
    const isAdmin = req.user!.isAdmin;

    const filters = isAdmin ? {} : { ownerId: userId };

    const stats = await prisma.document.groupBy({
      by: ['documentType'],
      where: filters,
      _count: true,
    });

    const totalSize = await prisma.document.aggregate({
      where: filters,
      _sum: {
        size: true,
      },
    });

    res.json({
      byType: stats,
      totalSize: totalSize._sum.size || 0,
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
