"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// Logs Controller — SMS logs with filters
// ============================================================
const express_1 = require("express");
const logs_repository_1 = require("../repositories/logs.repository");
const router = (0, express_1.Router)();
// Get SMS logs with filters
router.get('/', (req, res) => {
    try {
        const { status, dateFrom, dateTo, search, limit, offset } = req.query;
        const result = logs_repository_1.logsRepository.findAll({
            status: status,
            dateFrom: dateFrom,
            dateTo: dateTo,
            search: search,
            limit: limit ? parseInt(limit) : 50,
            offset: offset ? parseInt(offset) : 0,
        });
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Get daily SMS statistics
router.get('/daily-stats', (req, res) => {
    try {
        const days = parseInt(req.query.days) || 7;
        const stats = logs_repository_1.logsRepository.getDailyStats(days);
        res.json({ success: true, data: stats });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
exports.default = router;
