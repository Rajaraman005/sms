"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// Contacts Controller — Upload Excel + List contacts
// ============================================================
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const excel_service_1 = require("../services/excel.service");
const contacts_repository_1 = require("../repositories/contacts.repository");
const uploadDir = path_1.default.resolve(process.cwd(), 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname);
        cb(null, `upload_${Date.now()}${ext}`);
    },
});
const upload = (0, multer_1.default)({
    storage,
    fileFilter: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname).toLowerCase();
        if (['.xlsx', '.csv', '.xls'].includes(ext)) {
            cb(null, true);
        }
        else {
            cb(new Error('Only .xlsx, .xls, and .csv files are supported'));
        }
    },
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});
const router = (0, express_1.Router)();
// Upload Excel file — parse & validate
router.post('/upload', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            res.status(400).json({ success: false, error: 'No file uploaded' });
            return;
        }
        const result = excel_service_1.excelService.parseFile(req.file.path);
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Save validated contacts to database
router.post('/save', (req, res) => {
    try {
        const { contacts } = req.body;
        if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
            res.status(400).json({ success: false, error: 'No contacts to save' });
            return;
        }
        const ids = excel_service_1.excelService.saveContacts(contacts);
        res.json({ success: true, data: { saved: ids.length, ids } });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Get all contacts
router.get('/', (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const contacts = contacts_repository_1.contactsRepository.findAll(limit, offset);
        const total = contacts_repository_1.contactsRepository.count();
        res.json({ success: true, data: { contacts, total } });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Get expiring/expired contacts
router.get('/expiring', (_req, res) => {
    try {
        const contacts = contacts_repository_1.contactsRepository.findExpiringOrExpired();
        res.json({ success: true, data: contacts });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
exports.default = router;
