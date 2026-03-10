"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactsRepository = exports.ContactsRepository = void 0;
// ============================================================
// Contacts Repository — Database operations for contacts
// ============================================================
const db_1 = require("../database/db");
class ContactsRepository {
    findAll(limit = 100, offset = 0) {
        const db = (0, db_1.getDb)();
        return db.prepare('SELECT * FROM contacts ORDER BY uploaded_at DESC LIMIT ? OFFSET ?').all(limit, offset);
    }
    findById(id) {
        const db = (0, db_1.getDb)();
        return db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
    }
    findByBatchId(batchId) {
        const db = (0, db_1.getDb)();
        return db.prepare('SELECT * FROM contacts WHERE batch_id = ? ORDER BY id').all(batchId);
    }
    findByIds(ids) {
        const db = (0, db_1.getDb)();
        const placeholders = ids.map(() => '?').join(',');
        return db.prepare(`SELECT * FROM contacts WHERE id IN (${placeholders})`).all(...ids);
    }
    findExpiringOrExpired() {
        const db = (0, db_1.getDb)();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        return db.prepare("SELECT * FROM contacts WHERE end_date <= ? AND status IN ('expiring', 'expired') ORDER BY end_date").all(thirtyDaysFromNow.toISOString().split('T')[0]);
    }
    insertBatch(contacts) {
        const db = (0, db_1.getDb)();
        const insertStmt = db.prepare(`
      INSERT INTO contacts (batch_id, name, phone_number, vehicle_number, start_date, end_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
        const ids = [];
        const transaction = db.transaction((contacts) => {
            for (const c of contacts) {
                const result = insertStmt.run(c.batch_id, c.name, c.phone_number, c.vehicle_number, c.start_date, c.end_date, c.status);
                ids.push(result.lastInsertRowid);
            }
        });
        transaction(contacts);
        return ids;
    }
    findDuplicatePhones(phones) {
        const db = (0, db_1.getDb)();
        if (phones.length === 0)
            return [];
        const placeholders = phones.map(() => '?').join(',');
        const rows = db.prepare(`SELECT DISTINCT phone_number FROM contacts WHERE phone_number IN (${placeholders})`).all(...phones);
        return rows.map(r => r.phone_number);
    }
    count() {
        const db = (0, db_1.getDb)();
        const row = db.prepare('SELECT COUNT(*) as count FROM contacts').get();
        return row.count;
    }
    deleteByBatchId(batchId) {
        const db = (0, db_1.getDb)();
        const result = db.prepare('DELETE FROM contacts WHERE batch_id = ?').run(batchId);
        return result.changes;
    }
}
exports.ContactsRepository = ContactsRepository;
exports.contactsRepository = new ContactsRepository();
