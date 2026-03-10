// ============================================================
// Settings Controller — Supabase (async)
// ============================================================
import { Router, Request, Response } from 'express';
import { settingsRepository } from '../repositories/settings.repository';

const router = Router();

// Get all settings
router.get('/', async (_req: Request, res: Response) => {
  try {
    const settings = await settingsRepository.getAll();
    res.json({ success: true, data: settings });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update settings
router.put('/', async (req: Request, res: Response) => {
  try {
    await settingsRepository.updateAll(req.body);
    const updated = await settingsRepository.getAll();
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
