"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// Settings Controller — App configuration
// ============================================================
const express_1 = require("express");
const settings_repository_1 = require("../repositories/settings.repository");
const router = (0, express_1.Router)();
// Get all settings
router.get('/', (_req, res) => {
    try {
        const settings = settings_repository_1.settingsRepository.getAll();
        res.json({ success: true, data: settings });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Update settings
router.put('/', (req, res) => {
    try {
        const settings = req.body;
        settings_repository_1.settingsRepository.updateAll(settings);
        res.json({ success: true, message: 'Settings updated successfully' });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
exports.default = router;
