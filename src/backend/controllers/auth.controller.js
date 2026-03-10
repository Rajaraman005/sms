"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// Auth Controller — Login / Logout endpoints
// ============================================================
const express_1 = require("express");
const auth_service_1 = require("../services/auth.service");
const router = (0, express_1.Router)();
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            res.status(400).json({ success: false, error: 'Username and password are required' });
            return;
        }
        const result = await auth_service_1.authService.login(username, password);
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(401).json({ success: false, error: error.message });
    }
});
router.post('/logout', (_req, res) => {
    res.json({ success: true, message: 'Logged out successfully' });
});
exports.default = router;
