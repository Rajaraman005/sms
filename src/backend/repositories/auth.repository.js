"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRepository = exports.AuthRepository = void 0;
// ============================================================
// Auth Repository — Database operations for users
// ============================================================
const db_1 = require("../database/db");
class AuthRepository {
    findByUsername(username) {
        const db = (0, db_1.getDb)();
        return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    }
    findById(id) {
        const db = (0, db_1.getDb)();
        return db.prepare('SELECT id, username, role, created_at FROM users WHERE id = ?').get(id);
    }
    create(username, passwordHash, role = 'user') {
        const db = (0, db_1.getDb)();
        const result = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(username, passwordHash, role);
        return this.findById(result.lastInsertRowid);
    }
}
exports.AuthRepository = AuthRepository;
exports.authRepository = new AuthRepository();
