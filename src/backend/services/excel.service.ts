// ============================================================
// Excel Service — Supabase (async batch processing)
// ============================================================
import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import { Contact, ContactValidation, ExcelUploadResult } from '../../shared/types';
import { contactsRepository } from '../repositories/contacts.repository';
import { validatePhoneNumber, formatPhoneNumber, validateDate, validateRequired, getContactStatus } from '../utils/validator';
import logger from '../utils/logger';

// Expected column mappings (case-insensitive)
const COLUMN_MAP: Record<string, string> = {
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

export class ExcelService {
  /**
   * Parse Excel/CSV file and return validated contacts
   */
  async parseFile(filePath: string, userId?: number): Promise<ExcelUploadResult> {
    logger.info(`Parsing Excel file: ${filePath}`);

    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet);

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
    const validations: ContactValidation[] = [];
    const validContacts: Omit<Contact, 'id' | 'uploaded_at'>[] = [];
    const batchId = uuidv4();
    const phonesSeen = new Set<string>();
    let duplicateCount = 0;

    for (let i = 0; i < mappedRows.length; i++) {
      const row = mappedRows[i];
      const rowNum = i + 2; // Excel row (1-indexed + header)
      const rowValidations: ContactValidation[] = [];

      // Required fields
      const nameVal = validateRequired(row.name, 'Name', rowNum);
      if (nameVal) rowValidations.push(nameVal);

      const phoneVal = validatePhoneNumber(row.phone_number, rowNum);
      if (phoneVal) rowValidations.push(phoneVal);

      // Date validations
      const startDateVal = validateDate(row.start_date, 'StartDate', rowNum);
      if (startDateVal) rowValidations.push(startDateVal);

      const endDateVal = validateDate(row.end_date, 'EndDate', rowNum);
      if (endDateVal) rowValidations.push(endDateVal);

      // Duplicate check within file
      const formattedPhone = formatPhoneNumber(row.phone_number || '');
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
          status: getContactStatus(row.end_date),
        });
      }
    }

    // Check for duplicates in database (async, scoped to user)
    const existingPhones = userId
      ? await contactsRepository.findDuplicatePhones(validContacts.map(c => c.phone_number), userId)
      : [];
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

    logger.info(`Parsed ${rawRows.length} rows: ${validContacts.length} valid, ${rawRows.length - validContacts.length} invalid, ${duplicateCount} duplicates`);

    return {
      contacts: validContacts as Contact[],
      validations,
      duplicates: duplicateCount,
      total: rawRows.length,
      valid: validContacts.length,
      invalid: rawRows.length - validContacts.length,
    };
  }

  /**
   * Save validated contacts to database — batch-optimized for Supabase
   */
  async saveContacts(contacts: Omit<Contact, 'id' | 'uploaded_at'>[]): Promise<number[]> {
    const ids = await contactsRepository.insertBatch(contacts);
    logger.info(`Saved batch 1: ${ids.length} contacts`);
    return ids;
  }

  /**
   * Map raw Excel column names to standardized field names
   */
  private mapColumns(row: Record<string, any>): Record<string, string> {
    const mapped: Record<string, string> = {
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

export const excelService = new ExcelService();
