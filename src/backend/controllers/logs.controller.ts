// ============================================================
// Logs Controller — Multi-tenant (user_id scoped)
// ============================================================
import { Router, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { logsRepository } from '../repositories/logs.repository';

const router = Router();

router.get('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filters = {
      status: req.query.status as string,
      dateFrom: req.query.dateFrom as string,
      dateTo: req.query.dateTo as string,
      search: req.query.search as string,
      limit: parseInt(req.query.limit as string) || 50,
      offset: parseInt(req.query.offset as string) || 0,
    };

    const result = await logsRepository.findAll(req.user!.id, filters);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/daily-stats', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const stats = await logsRepository.getDailyStats(req.user!.id, days);
    res.json({ success: true, data: stats });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
