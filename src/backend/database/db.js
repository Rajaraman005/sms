"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDb = getDb;
exports.initDatabase = initDatabase;
exports.closeDatabase = closeDatabase;
// ============================================================
// Database Connection — SQLite with better-sqlite3
// ============================================================
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const electron_1 = require("electron");
let db;
function getDb() {
    if (!db) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return db;
}
function initDatabase() {
    const userDataPath = electron_1.app?.getPath('userData') || path_1.default.resolve(process.cwd(), 'data');
    const dbDir = path_1.default.join(userDataPath, 'data');
    if (!fs_1.default.existsSync(dbDir)) {
        fs_1.default.mkdirSync(dbDir, { recursive: true });
    }
    const dbPath = path_1.default.join(dbDir, 'sms_app.db');
    db = new better_sqlite3_1.default(dbPath);
    // Enable WAL mode for better concurrent read performance
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    // Read and execute schema
    const schemaPath = path_1.default.join(__dirname, '..', 'backend', 'database', 'schema.sql');
    let schemaSQL;
    if (fs_1.default.existsSync(schemaPath)) {
        schemaSQL = fs_1.default.readFileSync(schemaPath, 'utf-8');
    }
    else {
        // Fallback: schema embedded for production builds
        schemaSQL = getEmbeddedSchema();
    }
    // Execute each statement separately
    const statements = schemaSQL
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);
    const transaction = db.transaction(() => {
        for (const stmt of statements) {
            db.exec(stmt + ';');
        }
    });
    transaction();
    console.log(`[Database] Initialized at: ${dbPath}`);
    return db;
}
function closeDatabase() {
    if (db) {
        db.close();
        console.log('[Database] Connection closed.');
    }
}
function getEmbeddedSchema() {
    return `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'user',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  variables TEXT DEFAULT '[]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  vehicle_number TEXT,
  start_date TEXT,
  end_date TEXT,
  status TEXT DEFAULT 'pending',
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sms_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id),
  template_id INTEGER NOT NULL REFERENCES templates(id),
  phone_number TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'queued',
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  scheduled_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(contact_id, template_id)
);

CREATE TABLE IF NOT EXISTS sms_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER REFERENCES contacts(id),
  template_id INTEGER REFERENCES templates(id),
  phone_number TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'queued',
  provider_response TEXT,
  retry_count INTEGER DEFAULT 0,
  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contacts_batch ON contacts(batch_id);
CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts(phone_number);
CREATE INDEX IF NOT EXISTS idx_contacts_end_date ON contacts(end_date);
CREATE INDEX IF NOT EXISTS idx_sms_queue_status ON sms_queue(status);
CREATE INDEX IF NOT EXISTS idx_sms_queue_scheduled ON sms_queue(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_sms_logs_status ON sms_logs(status);
CREATE INDEX IF NOT EXISTS idx_sms_logs_created ON sms_logs(created_at);

INSERT OR IGNORE INTO users (username, password_hash, role)
VALUES ('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'admin');

INSERT OR IGNORE INTO settings (key, value) VALUES ('msg91_auth_key', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('msg91_sender_id', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('msg91_template_id', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('rate_limit', '10');
INSERT OR IGNORE INTO settings (key, value) VALUES ('retry_count', '3');
INSERT OR IGNORE INTO settings (key, value) VALUES ('retry_delay_ms', '5000');

INSERT OR IGNORE INTO templates (id, name, body, variables) VALUES (
  1,
  'Certificate Expiry Reminder',
  'Hello {{name}}, your vehicle {{vehicle}} control certificate expires on {{end_date}}. Please renew it at your earliest convenience.',
  '["name","vehicle","end_date"]'
);
  `;
}
