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
exports.excelService = exports.ExcelService = void 0;
// ============================================================
// Excel Service — XLSX/CSV parsing with batch processing
// ============================================================
const XLSX = __importStar(require("xlsx"));
const uuid_1 = require("uuid");
const contacts_repository_1 = require("../repositories/contacts.repository");
const validator_1 = require("../utils/validator");
const logger_1 = __importDefault(require("../utils/logger"));
const BATCH_SIZE = 500;
// Expected column mappings (case-insensitive)
const COLUMN_MAP = {
    'name': 'name',
    'phonenumber': 'phone_number',
    'phone_number': 'phone_number',
    'phone': 'phone_number',
    'mobile': 'phone_number',
    'vehiclenumber': 'vehicle_number',
    'vehicle_number': 'vehicle_number',
    'vehicle': 'vehicle_number',
    'startdate': 'start_date',
    'start_date': 'start_date',
    'enddate': 'end_date',
    'end_date': 'end_date',
};
class ExcelService {
    /**
     * Parse Excel/CSV file and return validated contacts
     */
    parseFile(filePath) {
        logger_1.default.info(`Parsing Excel file: ${filePath}`);
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json(sheet);
        if (rawRows.length === 0) {
            return {
                contacts: [],
                validations: [{ row: 0, field: 'file', message: 'Excel file is empty', severity: 'error' }],
                duplicates: 0,
                total: 0,
                valid: 0,
                invalid: 0,
            };
        }
        // Map columns
        const mappedRows = rawRows.map(row => this.mapColumns(row));
        // Validate all rows
        const validations = [];
        const validContacts = [];
        const batchId = (0, uuid_1.v4)();
        const phonesSeen = new Set();
        let duplicateCount = 0;
        for (let i = 0; i < mappedRows.length; i++) {
            const row = mappedRows[i];
            const rowNum = i + 2; // Excel row (1-indexed + header)
            const rowValidations = [];
            // Required fields
            const nameVal = (0, validator_1.validateRequired)(row.name, 'Name', rowNum);
            if (nameVal)
                rowValidations.push(nameVal);
            const phoneVal = (0, validator_1.validatePhoneNumber)(row.phone_number, rowNum);
            if (phoneVal)
                rowValidations.push(phoneVal);
            // Date validations
            const startDateVal = (0, validator_1.validateDate)(row.start_date, 'StartDate', rowNum);
            if (startDateVal)
                rowValidations.push(startDateVal);
            const endDateVal = (0, validator_1.validateDate)(row.end_date, 'EndDate', rowNum);
            if (endDateVal)
                rowValidations.push(endDateVal);
            // Duplicate check within file
            const formattedPhone = (0, validator_1.formatPhoneNumber)(row.phone_number || '');
            if (phonesSeen.has(formattedPhone)) {
                rowValidations.push({
                    row: rowNum,
                    field: 'PhoneNumber',
                    message: `Duplicate phone number in file: ${formattedPhone}`,
                    severity: 'warning',
                });
                duplicateCount++;
            }
            phonesSeen.add(formattedPhone);
            const hasErrors = rowValidations.some(v => v.severity === 'error');
            validations.push(...rowValidations);
            if (!hasErrors) {
                validContacts.push({
                    batch_id: batchId,
                    name: (row.name || '').toString().trim(),
                    phone_number: formattedPhone,
                    vehicle_number: (row.vehicle_number || '').toString().trim(),
                    start_date: row.start_date || '',
                    end_date: row.end_date || '',
                    status: (0, validator_1.getContactStatus)(row.end_date),
                });
            }
        }
        // Check for duplicates in database
        const existingPhones = contacts_repository_1.contactsRepository.findDuplicatePhones(validContacts.map(c => c.phone_number));
        if (existingPhones.length > 0) {
            for (const phone of existingPhones) {
                validations.push({
                    row: 0,
                    field: 'PhoneNumber',
                    message: `Phone ${phone} already exists in database`,
                    severity: 'warning',
                });
            }
            duplicateCount += existingPhones.length;
        }
        logger_1.default.info(`Parsed ${rawRows.length} rows: ${validContacts.length} valid, ${rawRows.length - validContacts.length} invalid, ${duplicateCount} duplicates`);
        return {
            contacts: validContacts,
            validations,
            duplicates: duplicateCount,
            total: rawRows.length,
            valid: validContacts.length,
            invalid: rawRows.length - validContacts.length,
        };
    }
    /**
     * Save validated contacts to database in batches
     */
    saveContacts(contacts) {
        const allIds = [];
        for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
            const batch = contacts.slice(i, i + BATCH_SIZE);
            const ids = contacts_repository_1.contactsRepository.insertBatch(batch);
            allIds.push(...ids);
            logger_1.default.info(`Saved batch ${Math.floor(i / BATCH_SIZE) + 1}: ${ids.length} contacts`);
        }
        return allIds;
    }
    /**
     * Map raw Excel column names to standardized field names
     */
    mapColumns(row) {
        const mapped = {
            name: '',
            phone_number: '',
            vehicle_number: '',
            start_date: '',
            end_date: '',
        };
        for (const [key, value] of Object.entries(row)) {
            const normalizedKey = key.toLowerCase().replace(/[\s\-]/g, '');
            const mappedField = COLUMN_MAP[normalizedKey];
            if (mappedField) {
                mapped[mappedField] = value?.toString() || '';
            }
        }
        return mapped;
    }
}
exports.ExcelService = ExcelService;
exports.excelService = new ExcelService();
