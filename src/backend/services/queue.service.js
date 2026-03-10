"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.queueService = exports.QueueService = void 0;
// ============================================================
// Queue Service — SQLite-backed queue worker with rate limiting
// ============================================================
const queue_repository_1 = require("../repositories/queue.repository");
const logs_repository_1 = require("../repositories/logs.repository");
const settings_repository_1 = require("../repositories/settings.repository");
const sms_service_1 = require("./sms.service");
const logger_1 = __importDefault(require("../utils/logger"));
class QueueService {
    constructor() {
        this.isProcessing = false;
        this.intervalId = null;
        this.statusListeners = [];
    }
    /**
     * Start the queue worker
     */
    start() {
        if (this.intervalId)
            return;
        logger_1.default.info('[Queue] Worker started');
        this.intervalId = setInterval(() => {
            this.processQueue();
        }, 1000); // Check every second
    }
    /**
     * Stop the queue worker
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            logger_1.default.info('[Queue] Worker stopped');
        }
    }
    /**
     * Add messages to the queue
     */
    enqueue(items) {
        const ids = queue_repository_1.queueRepository.enqueue(items);
        logger_1.default.info(`[Queue] Enqueued ${ids.length} messages`);
        this.notifyListeners();
        return ids;
    }
    /**
     * Get current queue status
     */
    getStatus() {
        return queue_repository_1.queueRepository.getStatus();
    }
    /**
     * Register a status listener for real-time updates
     */
    onStatusChange(listener) {
        this.statusListeners.push(listener);
        return () => {
            this.statusListeners = this.statusListeners.filter(l => l !== listener);
        };
    }
    /**
     * Process the queue — picks batch, sends with rate limiting
     */
    async processQueue() {
        if (this.isProcessing)
            return;
        const settings = settings_repository_1.settingsRepository.getAll();
        const rateLimit = parseInt(settings.rate_limit || '10', 10);
        const maxRetries = parseInt(settings.retry_count || '3', 10);
        const retryDelayMs = parseInt(settings.retry_delay_ms || '5000', 10);
        const delay = Math.ceil(1000 / rateLimit); // ms between each message
        // First, re-queue failed items for retry
        const failedForRetry = queue_repository_1.queueRepository.getFailedForRetry(maxRetries);
        for (const item of failedForRetry) {
            queue_repository_1.queueRepository.incrementRetry(item.id);
        }
        // Pick next batch
        const batch = queue_repository_1.queueRepository.pickBatch(rateLimit);
        if (batch.length === 0)
            return;
        this.isProcessing = true;
        logger_1.default.info(`[Queue] Processing batch of ${batch.length} messages (rate: ${rateLimit}/s)`);
        for (const item of batch) {
            try {
                // Mark as sending
                queue_repository_1.queueRepository.updateStatus(item.id, 'sending');
                this.notifyListeners();
                // Send SMS via MSG91
                const result = await sms_service_1.smsService.sendSms(item.phone_number, item.message, {
                    name: item.message, // Variables already replaced in message
                });
                if (result.success) {
                    // Mark as sent
                    queue_repository_1.queueRepository.updateStatus(item.id, 'sent');
                    logs_repository_1.logsRepository.create({
                        contact_id: item.contact_id,
                        template_id: item.template_id,
                        phone_number: item.phone_number,
                        message: item.message,
                        status: 'sent',
                        provider_response: result.response,
                        retry_count: item.retry_count,
                    });
                    logger_1.default.info(`[Queue] SMS sent to ${item.phone_number}`);
                }
                else {
                    // Handle failure
                    if (item.retry_count < item.max_retries) {
                        queue_repository_1.queueRepository.incrementRetry(item.id);
                        logger_1.default.warn(`[Queue] SMS failed to ${item.phone_number}, will retry (${item.retry_count + 1}/${item.max_retries})`);
                    }
                    else {
                        queue_repository_1.queueRepository.markFailed(item.id);
                        logs_repository_1.logsRepository.create({
                            contact_id: item.contact_id,
                            template_id: item.template_id,
                            phone_number: item.phone_number,
                            message: item.message,
                            status: 'failed',
                            provider_response: result.response,
                            retry_count: item.retry_count,
                        });
                        logger_1.default.error(`[Queue] SMS permanently failed to ${item.phone_number} after ${item.retry_count} retries`);
                    }
                }
            }
            catch (error) {
                queue_repository_1.queueRepository.markFailed(item.id);
                logs_repository_1.logsRepository.create({
                    contact_id: item.contact_id,
                    template_id: item.template_id,
                    phone_number: item.phone_number,
                    message: item.message,
                    status: 'failed',
                    provider_response: error.message,
                    retry_count: item.retry_count,
                });
                logger_1.default.error(`[Queue] Unexpected error for ${item.phone_number}: ${error.message}`);
            }
            this.notifyListeners();
            // Rate limiting delay
            await this.sleep(delay);
        }
        this.isProcessing = false;
        this.notifyListeners();
    }
    notifyListeners() {
        const status = this.getStatus();
        for (const listener of this.statusListeners) {
            try {
                listener(status);
            }
            catch { }
        }
    }
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
exports.QueueService = QueueService;
exports.queueService = new QueueService();
