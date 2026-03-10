"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateRepository = exports.TemplateRepository = void 0;
// ============================================================
// Template Repository — Database operations for SMS templates
// ============================================================
const db_1 = require("../database/db");
class TemplateRepository {
    findAll() {
        const db = (0, db_1.getDb)();
        return db.prepare('SELECT * FROM templates ORDER BY created_at DESC').all();
    }
    findById(id) {
        const db = (0, db_1.getDb)();
        return db.prepare('SELECT * FROM templates WHERE id = ?').get(id);
    }
    create(name, body, variables) {
        const db = (0, db_1.getDb)();
        const result = db.prepare('INSERT INTO templates (name, body, variables) VALUES (?, ?, ?)').run(name, body, JSON.stringify(variables));
        return this.findById(result.lastInsertRowid);
    }
    update(id, name, body, variables) {
        const db = (0, db_1.getDb)();
        db.prepare('UPDATE templates SET name = ?, body = ?, variables = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(name, body, JSON.stringify(variables), id);
        return this.findById(id);
    }
    delete(id) {
        const db = (0, db_1.getDb)();
        const result = db.prepare('DELETE FROM templates WHERE id = ?').run(id);
        return result.changes > 0;
    }
    count() {
        const db = (0, db_1.getDb)();
        const row = db.prepare('SELECT COUNT(*) as count FROM templates').get();
        return row.count;
    }
}
exports.TemplateRepository = TemplateRepository;
exports.templateRepository = new TemplateRepository();
