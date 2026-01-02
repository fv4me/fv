import { Router } from 'express';
import multer from 'multer';
import {
  uploadDocument,
  listDocuments,
  downloadDocument,
  deleteDocument,
  getDocumentStats,
} from '../controllers/documents';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const upload = multer({ dest: '/tmp' });

router.use(authMiddleware);

router.post('/upload', upload.single('file'), uploadDocument);
router.get('/list', listDocuments);
router.get('/stats', getDocumentStats);
router.get('/download/:documentId', downloadDocument);
router.delete('/:documentId', deleteDocument);

export default router;
