"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// Dashboard Controller — Stats + Charts data
// ============================================================
const express_1 = require("express");
const contacts_repository_1 = require("../repositories/contacts.repository");
const logs_repository_1 = require("../repositories/logs.repository");
const template_repository_1 = require("../repositories/template.repository");
const queue_repository_1 = require("../repositories/queue.repository");
const router = (0, express_1.Router)();
// Get dashboard statistics
router.get('/stats', (_req, res) => {
    try {
        const stats = {
            total_contacts: contacts_repository_1.contactsRepository.count(),
            sms_sent_today: logs_repository_1.logsRepository.getSentToday(),
            sms_failed: logs_repository_1.logsRepository.getFailedCount(),
            sms_pending: logs_repository_1.logsRepository.getPendingCount(),
            templates_count: template_repository_1.templateRepository.count(),
        };
        res.json({ success: true, data: stats });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Get daily SMS chart data
router.get('/chart', (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const daily = logs_repository_1.logsRepository.getDailyStats(days);
        // Fill missing dates
        const result = [];
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        for (let i = 0; i <= days; i++) {
            const date = new Date(startDate);
            date.setDate(date.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];
            const existing = daily.find(d => d.date === dateStr);
            result.push({
                date: dateStr,
                sent: existing?.sent || 0,
                failed: existing?.failed || 0,
            });
        }
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Get queue status for dashboard
router.get('/queue', (_req, res) => {
    try {
        const status = queue_repository_1.queueRepository.getStatus();
        res.json({ success: true, data: status });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
exports.default = router;
