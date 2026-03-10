"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.queueRepository = exports.QueueRepository = void 0;
// ============================================================
// SMS Queue Repository — Persistent SQLite-backed queue
// ============================================================
const db_1 = require("../database/db");
class QueueRepository {
    enqueue(items) {
        const db = (0, db_1.getDb)();
        const stmt = db.prepare(`
      INSERT OR IGNORE INTO sms_queue (contact_id, template_id, phone_number, message, status, retry_count, max_retries, scheduled_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
        const ids = [];
        const transaction = db.transaction((items) => {
            for (const item of items) {
                const result = stmt.run(item.contact_id, item.template_id, item.phone_number, item.message, item.status || 'queued', item.retry_count || 0, item.max_retries || 3, item.scheduled_at || null);
                if (result.changes > 0) {
                    ids.push(result.lastInsertRowid);
                }
            }
        });
        transaction(items);
        return ids;
    }
    /**
     * Pick next batch of items to process
     */
    pickBatch(batchSize = 10) {
        const db = (0, db_1.getDb)();
        const now = new Date().toISOString();
        return db.prepare(`
      SELECT * FROM sms_queue
      WHERE status = 'queued'
      AND (scheduled_at IS NULL OR scheduled_at <= ?)
      ORDER BY created_at ASC
      LIMIT ?
    `).all(now, batchSize);
    }
    updateStatus(id, status, providerResponse) {
        const db = (0, db_1.getDb)();
        db.prepare('UPDATE sms_queue SET status = ? WHERE id = ?').run(status, id);
    }
    incrementRetry(id) {
        const db = (0, db_1.getDb)();
        db.prepare('UPDATE sms_queue SET retry_count = retry_count + 1, status = \'queued\' WHERE id = ?').run(id);
    }
    markFailed(id) {
        const db = (0, db_1.getDb)();
        db.prepare("UPDATE sms_queue SET status = 'failed' WHERE id = ?").run(id);
    }
    getStatus() {
        const db = (0, db_1.getDb)();
        const total = db.prepare('SELECT COUNT(*) as c FROM sms_queue').get().c;
        const queued = db.prepare("SELECT COUNT(*) as c FROM sms_queue WHERE status = 'queued'").get().c;
        const sending = db.prepare("SELECT COUNT(*) as c FROM sms_queue WHERE status = 'sending'").get().c;
        const sent = db.prepare("SELECT COUNT(*) as c FROM sms_queue WHERE status = 'sent'").get().c;
        const failed = db.prepare("SELECT COUNT(*) as c FROM sms_queue WHERE status = 'failed'").get().c;
        const progress = total > 0 ? Math.round(((sent + failed) / total) * 100) : 0;
        return { total, queued, sending, sent, failed, progress };
    }
    clearCompleted() {
        const db = (0, db_1.getDb)();
        const result = db.prepare("DELETE FROM sms_queue WHERE status IN ('sent', 'failed')").run();
        return result.changes;
    }
    getFailedForRetry(maxRetries) {
        const db = (0, db_1.getDb)();
        return db.prepare(`
      SELECT * FROM sms_queue
      WHERE status = 'failed' AND retry_count < max_retries
      ORDER BY created_at ASC
    `).all();
    }
}
exports.QueueRepository = QueueRepository;
exports.queueRepository = new QueueRepository();
