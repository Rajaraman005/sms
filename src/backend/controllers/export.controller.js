"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// Export Controller — Download reports
// ============================================================
const express_1 = require("express");
const export_service_1 = require("../services/export.service");
const path_1 = __importDefault(require("path"));
const router = (0, express_1.Router)();
// Export SMS logs
router.get('/logs', (req, res) => {
    try {
        const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
        const filepath = export_service_1.exportService.exportLogs(format);
        res.download(filepath, path_1.default.basename(filepath));
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Export failed SMS
router.get('/failed', (req, res) => {
    try {
        const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
        const filepath = export_service_1.exportService.exportFailed(format);
        res.download(filepath, path_1.default.basename(filepath));
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Export contacts
router.get('/contacts', (req, res) => {
    try {
        const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
        const filepath = export_service_1.exportService.exportContacts(format);
        res.download(filepath, path_1.default.basename(filepath));
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
exports.default = router;
