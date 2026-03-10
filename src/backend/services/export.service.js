"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportService = exports.ExportService = void 0;
// ============================================================
// Export Service — Generate Excel/CSV reports
// ============================================================
const XLSX = __importStar(require("xlsx"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const logs_repository_1 = require("../repositories/logs.repository");
const contacts_repository_1 = require("../repositories/contacts.repository");
const logger_1 = __importDefault(require("../utils/logger"));
class ExportService {
    /**
     * Export SMS logs
     */
    exportLogs(format) {
        const logs = logs_repository_1.logsRepository.getForExport('all');
        return this.generateFile(logs, 'sms_logs', format);
    }
    /**
     * Export failed SMS only
     */
    exportFailed(format) {
        const logs = logs_repository_1.logsRepository.getForExport('failed');
        return this.generateFile(logs, 'failed_sms', format);
    }
    /**
     * Export contacts
     */
    exportContacts(format) {
        const contacts = contacts_repository_1.contactsRepository.findAll(100000, 0);
        const data = contacts.map(c => ({
            Name: c.name,
            'Phone Number': c.phone_number,
            'Vehicle Number': c.vehicle_number,
            'Start Date': c.start_date,
            'End Date': c.end_date,
            Status: c.status,
            'Uploaded At': c.uploaded_at,
        }));
        return this.generateFile(data, 'contacts', format);
    }
    generateFile(data, filePrefix, format) {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, 'Data');
        const exportDir = path_1.default.resolve(process.cwd(), 'exports');
        if (!fs_1.default.existsSync(exportDir)) {
            fs_1.default.mkdirSync(exportDir, { recursive: true });
        }
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `${filePrefix}_${timestamp}.${format}`;
        const filepath = path_1.default.join(exportDir, filename);
        if (format === 'csv') {
            const csv = XLSX.utils.sheet_to_csv(ws);
            fs_1.default.writeFileSync(filepath, csv);
        }
        else {
            XLSX.writeFile(wb, filepath);
        }
        logger_1.default.info(`Exported ${data.length} rows to ${filepath}`);
        return filepath;
    }
}
exports.ExportService = ExportService;
exports.exportService = new ExportService();
