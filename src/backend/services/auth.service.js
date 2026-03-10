"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
// ============================================================
// Auth Service — Authentication with JWT + bcrypt
// ============================================================
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const auth_repository_1 = require("../repositories/auth.repository");
const logger_1 = __importDefault(require("../utils/logger"));
const JWT_SECRET = 'sms-desktop-enterprise-secret-key-2024';
const TOKEN_EXPIRY = '24h';
class AuthService {
    async login(username, password) {
        const user = auth_repository_1.authRepository.findByUsername(username);
        if (!user) {
            logger_1.default.warn(`Login failed: user "${username}" not found`);
            throw new Error('Invalid credentials');
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isMatch) {
            logger_1.default.warn(`Login failed: incorrect password for "${username}"`);
            throw new Error('Invalid credentials');
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
        logger_1.default.info(`User "${username}" logged in successfully`);
        return {
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                created_at: user.created_at,
            },
        };
    }
    verifyToken(token) {
        try {
            const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
            return {
                id: decoded.id,
                username: decoded.username,
                role: decoded.role,
                created_at: '',
            };
        }
        catch {
            throw new Error('Invalid or expired token');
        }
    }
    async hashPassword(password) {
        return bcryptjs_1.default.hash(password, 10);
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
