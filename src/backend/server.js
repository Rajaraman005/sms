"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startServer = startServer;
// ============================================================
// Express Server — API Server for the SMS Desktop App
// ============================================================
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const auth_middleware_1 = require("./middleware/auth.middleware");
const auth_controller_1 = __importDefault(require("./controllers/auth.controller"));
const template_controller_1 = __importDefault(require("./controllers/template.controller"));
const contacts_controller_1 = __importDefault(require("./controllers/contacts.controller"));
const sms_controller_1 = __importDefault(require("./controllers/sms.controller"));
const logs_controller_1 = __importDefault(require("./controllers/logs.controller"));
const settings_controller_1 = __importDefault(require("./controllers/settings.controller"));
const dashboard_controller_1 = __importDefault(require("./controllers/dashboard.controller"));
const export_controller_1 = __importDefault(require("./controllers/export.controller"));
const logger_1 = __importDefault(require("./utils/logger"));
const app = (0, express_1.default)();
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
// Request logging
app.use((req, _res, next) => {
    logger_1.default.info(`${req.method} ${req.path}`);
    next();
});
// Public routes
app.use('/api/auth', auth_controller_1.default);
// Protected routes
app.use('/api/dashboard', auth_middleware_1.authMiddleware, dashboard_controller_1.default);
app.use('/api/templates', auth_middleware_1.authMiddleware, template_controller_1.default);
app.use('/api/contacts', auth_middleware_1.authMiddleware, contacts_controller_1.default);
app.use('/api/sms', auth_middleware_1.authMiddleware, sms_controller_1.default);
app.use('/api/logs', auth_middleware_1.authMiddleware, logs_controller_1.default);
app.use('/api/settings', auth_middleware_1.authMiddleware, settings_controller_1.default);
app.use('/api/export', auth_middleware_1.authMiddleware, export_controller_1.default);
// Health check
app.get('/api/health', (_req, res) => {
    res.json({ success: true, message: 'SMS Desktop API is running' });
});
// Error handler
app.use((err, _req, res, _next) => {
    logger_1.default.error('Unhandled error:', err);
    res.status(500).json({ success: false, error: 'Internal server error' });
});
function startServer(port = 3001) {
    return new Promise((resolve) => {
        app.listen(port, () => {
            logger_1.default.info(`API Server running on http://localhost:${port}`);
            resolve();
        });
    });
}
exports.default = app;
