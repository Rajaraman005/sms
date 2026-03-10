"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logsRepository = exports.LogsRepository = void 0;
// ============================================================
// SMS Logs Repository — Database operations for SMS logs
// ============================================================
const db_1 = require("../database/db");
class LogsRepository {
    findAll(filters = {}) {
        const db = (0, db_1.getDb)();
        let whereClause = 'WHERE 1=1';
        const params = [];
        if (filters.status) {
            whereClause += ' AND l.status = ?';
            params.push(filters.status);
        }
        if (filters.dateFrom) {
            whereClause += ' AND l.created_at >= ?';
            params.push(filters.dateFrom);
        }
        if (filters.dateTo) {
            whereClause += ' AND l.created_at <= ?';
            params.push(filters.dateTo + ' 23:59:59');
        }
        if (filters.search) {
            whereClause += ' AND (l.phone_number LIKE ? OR l.message LIKE ? OR c.name LIKE ?)';
            const searchParam = `%${filters.search}%`;
            params.push(searchParam, searchParam, searchParam);
        }
        const countRow = db.prepare(`
      SELECT COUNT(*) as count FROM sms_logs l LEFT JOIN contacts c ON l.contact_id = c.id ${whereClause}
    `).get(...params);
        const limit = filters.limit || 50;
        const offset = filters.offset || 0;
        const logs = db.prepare(`
      SELECT l.*, c.name as contact_name, c.vehicle_number
      FROM sms_logs l
      LEFT JOIN contacts c ON l.contact_id = c.id
      ${whereClause}
      ORDER BY l.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);
        return { logs, total: countRow.count };
    }
    create(log) {
        const db = (0, db_1.getDb)();
        const result = db.prepare(`
      INSERT INTO sms_logs (contact_id, template_id, phone_number, message, status, provider_response, retry_count, sent_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ${log.status === 'sent' ? 'CURRENT_TIMESTAMP' : 'NULL'})
    `).run(log.contact_id, log.template_id, log.phone_number, log.message, log.status, log.provider_response || null, log.retry_count || 0);
        return result.lastInsertRowid;
    }
    updateStatus(id, status, providerResponse) {
        const db = (0, db_1.getDb)();
        const sentAt = status === 'sent' ? ', sent_at = CURRENT_TIMESTAMP' : '';
        db.prepare(`UPDATE sms_logs SET status = ?, provider_response = ?${sentAt} WHERE id = ?`).run(status, providerResponse || null, id);
    }
    getSentToday() {
        const db = (0, db_1.getDb)();
        const today = new Date().toISOString().split('T')[0];
        const row = db.prepare("SELECT COUNT(*) as count FROM sms_logs WHERE status = 'sent' AND DATE(created_at) = ?").get(today);
        return row.count;
    }
    getFailedCount() {
        const db = (0, db_1.getDb)();
        const row = db.prepare("SELECT COUNT(*) as count FROM sms_logs WHERE status = 'failed'").get();
        return row.count;
    }
    getPendingCount() {
        const db = (0, db_1.getDb)();
        const row = db.prepare("SELECT COUNT(*) as count FROM sms_logs WHERE status IN ('queued', 'sending')").get();
        return row.count;
    }
    getDailyStats(days = 7) {
        const db = (0, db_1.getDb)();
        return db.prepare(`
      SELECT
        DATE(created_at) as date,
        SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
      FROM sms_logs
      WHERE created_at >= DATE('now', ?)
      GROUP BY DATE(created_at)
      ORDER BY date
    `).all(`-${days} days`);
    }
    getForExport(type) {
        const db = (0, db_1.getDb)();
        const whereClause = type === 'failed' ? "WHERE l.status = 'failed'" : '';
        return db.prepare(`
      SELECT l.phone_number, l.message, l.status, l.provider_response, l.retry_count, l.sent_at, l.created_at,
             c.name as contact_name, c.vehicle_number
      FROM sms_logs l
      LEFT JOIN contacts c ON l.contact_id = c.id
      ${whereClause}
      ORDER BY l.created_at DESC
    `).all();
    }
}
exports.LogsRepository = LogsRepository;
exports.logsRepository = new LogsRepository();
