// ============================================================
// Template Controller — Multi-tenant (user_id scoped)
// ============================================================
import { Router, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { templateService } from '../services/template.service';

const router = Router();

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const templates = await templateService.getAll(req.user!.id);
    res.json({ success: true, data: templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const template = await templateService.getById(parseInt(req.params.id), req.user!.id);
    if (!template) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }
    res.json({ success: true, data: template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, body } = req.body;
    if (!name || !body) {
      res.status(400).json({ success: false, error: 'Name and body are required' });
      return;
    }
    const template = await templateService.create(req.user!.id, name, body);
    res.json({ success: true, data: template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, body } = req.body;
    const template = await templateService.update(parseInt(req.params.id), req.user!.id, name, body);
    if (!template) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }
    res.json({ success: true, data: template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deleted = await templateService.delete(parseInt(req.params.id), req.user!.id);
    res.json({ success: true, data: { deleted } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/preview', (req: AuthenticatedRequest, res: Response) => {
  try {
    const { body: templateBody, data } = req.body;
    const preview = templateService.previewMessage(templateBody, data);
    res.json({ success: true, data: { preview } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
