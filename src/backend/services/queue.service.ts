// ============================================================
// Queue Service — Crash-safe SMS queue with user_id tracking
// ============================================================
import { queueRepository } from '../repositories/queue.repository';
import { logsRepository } from '../repositories/logs.repository';
import { settingsRepository } from '../repositories/settings.repository';
import { sendSms } from './sms.service';
import { SmsQueueItem, QueueStatus } from '../../shared/types';
import logger from '../utils/logger';

export class QueueService {
  private isProcessing: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;
  private statusListeners: ((status: QueueStatus) => void)[] = [];

  start(): void {
    if (this.intervalId) return;
    logger.info('[Queue] Worker started');
    this.intervalId = setInterval(() => {
      this.processQueue();
    }, 1000);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      logger.info('[Queue] Worker stopped');
    }
  }

  async enqueue(items: Omit<SmsQueueItem, 'id' | 'created_at'>[]): Promise<number[]> {
    const ids = await queueRepository.enqueue(items);
    logger.info(`[Queue] Enqueued ${ids.length} messages`);
    await this.notifyListeners();
    return ids;
  }

  async getStatus(userId?: number): Promise<QueueStatus> {
    return queueRepository.getStatus(userId);
  }

  onStatusChange(listener: (status: QueueStatus) => void): () => void {
    this.statusListeners.push(listener);
    return () => {
      this.statusListeners = this.statusListeners.filter(l => l !== listener);
    };
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessing) return;

    try {
      const settings = await settingsRepository.getAll();
      const rateLimit = parseInt(settings.rate_limit || '10', 10);
      const maxRetries = parseInt(settings.retry_count || '3', 10);
      const delay = Math.ceil(1000 / rateLimit);

      const failedForRetry = await queueRepository.getFailedForRetry(maxRetries);
      for (const item of failedForRetry) {
        await queueRepository.incrementRetry(item.id);
      }

      const batch = await queueRepository.pickBatch(rateLimit);
      if (batch.length === 0) return;

      this.isProcessing = true;
      logger.info(`[Queue] Processing batch of ${batch.length} messages (rate: ${rateLimit}/s)`);

      for (const item of batch) {
        try {
          await queueRepository.updateStatus(item.id, 'sending');
          await this.notifyListeners();

          // Pass user_id for daily limit enforcement
          const result = await sendSms(item.phone_number, item.message, item.user_id);

          if (result.success) {
            await queueRepository.updateStatus(item.id, 'sent');
            await logsRepository.create({
              user_id: item.user_id,
              contact_id: item.contact_id,
              template_id: item.template_id,
              phone_number: item.phone_number,
              message: item.message,
              status: 'sent',
              provider_response: result.response,
              retry_count: item.retry_count,
            });
            logger.info(`[Queue] SMS sent to ${item.phone_number}`);
          } else {
            if (item.retry_count < item.max_retries) {
              await queueRepository.incrementRetry(item.id);
              logger.warn(`[Queue] SMS failed to ${item.phone_number}, will retry (${item.retry_count + 1}/${item.max_retries})`);
            } else {
              await queueRepository.markFailed(item.id);
              await logsRepository.create({
                user_id: item.user_id,
                contact_id: item.contact_id,
                template_id: item.template_id,
                phone_number: item.phone_number,
                message: item.message,
                status: 'failed',
                provider_response: result.response,
                retry_count: item.retry_count,
              });
              logger.error(`[Queue] SMS permanently failed to ${item.phone_number} after ${item.retry_count} retries`);
            }
          }
        } catch (error) {
          await queueRepository.markFailed(item.id);
          await logsRepository.create({
            user_id: item.user_id,
            contact_id: item.contact_id,
            template_id: item.template_id,
            phone_number: item.phone_number,
            message: item.message,
            status: 'failed',
            provider_response: (error as Error).message,
            retry_count: item.retry_count,
          });
          logger.error(`[Queue] Error for ${item.phone_number}: ${(error as Error).message}`);
        }

        await this.notifyListeners();
        await this.sleep(delay);
      }
    } catch (err) {
      logger.error(`[Queue] Process error: ${(err as Error).message}`);
    } finally {
      this.isProcessing = false;
      await this.notifyListeners();
    }
  }

  private async notifyListeners(): Promise<void> {
    try {
      const status = await this.getStatus();
      for (const listener of this.statusListeners) {
        try { listener(status); } catch {}
      }
    } catch {}
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const queueService = new QueueService();
