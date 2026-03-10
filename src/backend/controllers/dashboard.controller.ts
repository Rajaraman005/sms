// ============================================================
// Dashboard Controller — Multi-tenant (user_id scoped)
// ============================================================
import { Router, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { supabase } from '../database/supabase';
import { queueService } from '../services/queue.service';

const router = Router();

router.get('/stats', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data, error } = await supabase.rpc('dashboard_stats', { p_user_id: req.user!.id });
    if (error) throw new Error(error.message);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/chart', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const { data, error } = await supabase.rpc('daily_sms_stats', {
      p_user_id: req.user!.id,
      days_back: days,
    });
    if (error) throw new Error(error.message);
    res.json({ success: true, data: data || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/queue', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = await queueService.getStatus(req.user!.id);
    res.json({ success: true, data: status });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
