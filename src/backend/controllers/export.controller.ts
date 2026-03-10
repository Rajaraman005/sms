// ============================================================
// Export Controller — Multi-tenant (user_id scoped)
// ============================================================
import { Router, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { exportService } from '../services/export.service';

const router = Router();

router.get('/:type', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const type = req.params.type as 'logs' | 'failed' | 'contacts';
    const format = (req.query.format as string) || 'xlsx';
    const userId = req.user!.id;

    let filepath: string;

    switch (type) {
      case 'logs':
        filepath = await exportService.exportLogs(userId, format as 'xlsx' | 'csv');
        break;
      case 'failed':
        filepath = await exportService.exportFailed(userId, format as 'xlsx' | 'csv');
        break;
      case 'contacts':
        filepath = await exportService.exportContacts(userId, format as 'xlsx' | 'csv');
        break;
      default:
        res.status(400).json({ success: false, error: 'Invalid export type' });
        return;
    }

    res.download(filepath);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
