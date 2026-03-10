// ============================================================
// SMS Controller — Multi-tenant (user_id scoped + daily limits)
// ============================================================
import { Router, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { queueService } from '../services/queue.service';
import { templateService } from '../services/template.service';
import { testConnection, checkUserDailyLimit } from '../services/sms.service';
import { contactsRepository } from '../repositories/contacts.repository';
import { SmsSendRequest, SmsQueueItem } from '../../shared/types';

const router = Router();

router.post('/send', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { contact_ids, template_id, schedule_at }: SmsSendRequest = req.body;

    if (!contact_ids || contact_ids.length === 0) {
      res.status(400).json({ success: false, error: 'No contacts selected' });
      return;
    }

    if (!template_id) {
      res.status(400).json({ success: false, error: 'Template is required' });
      return;
    }

    // Check daily limit before enqueuing
    const limitCheck = await checkUserDailyLimit(userId);
    if (!limitCheck.allowed) {
      res.status(429).json({
        success: false,
        error: `Daily SMS limit reached (${limitCheck.sent}/${limitCheck.limit}). Try again tomorrow.`,
      });
      return;
    }

    // Cap batch to remaining daily limit
    const cappedIds = contact_ids.slice(0, limitCheck.remaining);

    const template = await templateService.getById(template_id, userId);
    if (!template) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }

    const contacts = await contactsRepository.findByIds(cappedIds, userId);
    if (contacts.length === 0) {
      res.status(404).json({ success: false, error: 'No valid contacts found' });
      return;
    }

    const queueItems: Omit<SmsQueueItem, 'id' | 'created_at'>[] = contacts.map(contact => ({
      user_id: userId,
      contact_id: contact.id,
      template_id: template.id,
      phone_number: contact.phone_number,
      message: templateService.renderMessage(template, contact),
      status: 'queued' as const,
      retry_count: 0,
      max_retries: 3,
      scheduled_at: schedule_at || null,
    }));

    const ids = await queueService.enqueue(queueItems);

    res.json({
      success: true,
      data: {
        queued: ids.length,
        skipped_duplicates: contacts.length - ids.length,
        scheduled: !!schedule_at,
        daily_remaining: limitCheck.remaining - ids.length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/queue-status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = await queueService.getStatus(req.user!.id);
    res.json({ success: true, data: status });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/test-connection', async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await testConnection();
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/preview', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { contact_ids, template_id } = req.body;

    const template = await templateService.getById(template_id, userId);
    if (!template) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }

    const contacts = await contactsRepository.findByIds(contact_ids.slice(0, 5), userId);
    const previews = contacts.map(contact => ({
      name: contact.name,
      phone: contact.phone_number,
      vehicle: contact.vehicle_number,
      message: templateService.renderMessage(template, contact),
    }));

    res.json({ success: true, data: previews });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
