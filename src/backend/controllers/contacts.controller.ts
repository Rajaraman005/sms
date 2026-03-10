// ============================================================
// Contacts Controller — Multi-tenant (user_id scoped)
// ============================================================
import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { excelService } from '../services/excel.service';
import { contactsRepository } from '../repositories/contacts.repository';

const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `upload_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.xlsx', '.csv', '.xls'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx, .xls, and .csv files are supported'));
    }
  },
  limits: { fileSize: 50 * 1024 * 1024 },
});

const router = Router();

router.post('/upload', upload.single('file'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: 'No file uploaded' });
      return;
    }
    const result = await excelService.parseFile(req.file.path, req.user!.id);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/save', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { contacts } = req.body;
    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      res.status(400).json({ success: false, error: 'No contacts to save' });
      return;
    }
    // Inject user_id into every contact before saving
    const contactsWithUser = contacts.map((c: any) => ({ ...c, user_id: req.user!.id }));
    const ids = await excelService.saveContacts(contactsWithUser);
    res.json({ success: true, data: { saved: ids.length, ids } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    const offset = parseInt(req.query.offset as string) || 0;
    const contacts = await contactsRepository.findAll(req.user!.id, limit, offset);
    const total = await contactsRepository.count(req.user!.id);
    res.json({ success: true, data: { contacts, total } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/expiring', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const contacts = await contactsRepository.findExpiringOrExpired(req.user!.id);
    res.json({ success: true, data: contacts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
