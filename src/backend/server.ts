// ============================================================
// Express Server — Enterprise SMS Desktop App
// ============================================================
// Security: CORS locked to localhost, rate-limited auth,
// admin-only settings, 127.0.0.1 binding
// ============================================================
import express from 'express';
import cors from 'cors';
import { authMiddleware } from './middleware/auth.middleware';
import { adminMiddleware } from './middleware/admin.middleware';
import authController from './controllers/auth.controller';
import templateController from './controllers/template.controller';
import contactsController from './controllers/contacts.controller';
import smsController from './controllers/sms.controller';
import logsController from './controllers/logs.controller';
import settingsController from './controllers/settings.controller';
import dashboardController from './controllers/dashboard.controller';
import exportController from './controllers/export.controller';
import logger from './utils/logger';

const app = express();

// ── CORS: Only allow localhost (Electron renderer + Vite dev) ──
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS blocked'));
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ── Rate limiter for auth endpoints (brute-force protection) ──
const authRateLimit = createRateLimiter(10, 60_000); // 10 req/min per IP

// ── Request logging ──
app.use((req, _res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// ── Public routes (rate-limited) ──
app.use('/api/auth', authRateLimit, authController);

// ── Protected routes ──
app.use('/api/dashboard', authMiddleware, dashboardController);
app.use('/api/templates', authMiddleware, templateController);
app.use('/api/contacts', authMiddleware, contactsController);
app.use('/api/sms', authMiddleware, smsController);
app.use('/api/logs', authMiddleware, logsController);
app.use('/api/export', authMiddleware, exportController);

// ── Admin-only routes ──
app.use('/api/settings', authMiddleware, adminMiddleware, settingsController);

// ── Health check ──
app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'SMS Desktop API is running' });
});

// ── Global error handler (never leak internals) ──
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// ── Bind to 127.0.0.1 only — not accessible from network ──
export function startServer(port: number = 3001): Promise<void> {
  return new Promise((resolve) => {
    app.listen(port, '127.0.0.1', () => {
      logger.info(`API Server running on http://127.0.0.1:${port}`);
      resolve();
    });
  });
}

export default app;

// ── In-memory rate limiter (zero dependencies) ──
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetTime: number }>();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (now > entry.resetTime) hits.delete(key);
    }
  }, 60_000);

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = req.ip || '127.0.0.1';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now > entry.resetTime) {
      hits.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    entry.count++;
    if (entry.count > maxRequests) {
      res.status(429).json({ success: false, error: 'Too many requests. Try again later.' });
      return;
    }
    next();
  };
}
