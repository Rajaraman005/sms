"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settingsRepository = exports.SettingsRepository = void 0;
// ============================================================
// Settings Repository — Key-value settings store
// ============================================================
const db_1 = require("../database/db");
class SettingsRepository {
    get(key) {
        const db = (0, db_1.getDb)();
        const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
        return row?.value;
    }
    set(key, value) {
        const db = (0, db_1.getDb)();
        db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
    }
    getAll() {
        const db = (0, db_1.getDb)();
        const rows = db.prepare('SELECT key, value FROM settings').all();
        const settings = {};
        for (const row of rows) {
            settings[row.key] = row.value;
        }
        return settings;
    }
    updateAll(settings) {
        const db = (0, db_1.getDb)();
        const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
        const transaction = db.transaction((entries) => {
            for (const [key, value] of entries) {
                stmt.run(key, value);
            }
        });
        transaction(Object.entries(settings));
    }
}
exports.SettingsRepository = SettingsRepository;
exports.settingsRepository = new SettingsRepository();
