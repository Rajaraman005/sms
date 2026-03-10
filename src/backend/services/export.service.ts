// ============================================================
// Export Service — Multi-tenant (user_id scoped, Excel/CSV)
// ============================================================
import * as XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';
import { logsRepository } from '../repositories/logs.repository';
import { contactsRepository } from '../repositories/contacts.repository';
import logger from '../utils/logger';

export class ExportService {
  async exportLogs(userId: number, format: 'xlsx' | 'csv'): Promise<string> {
    const logs = await logsRepository.getForExport(userId, 'all');
    return this.generateFile(logs, 'sms_logs', format);
  }

  async exportFailed(userId: number, format: 'xlsx' | 'csv'): Promise<string> {
    const logs = await logsRepository.getForExport(userId, 'failed');
    return this.generateFile(logs, 'failed_sms', format);
  }

  async exportContacts(userId: number, format: 'xlsx' | 'csv'): Promise<string> {
    const contacts = await contactsRepository.findAll(userId, 100000, 0);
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

  private generateFile(data: any[], filePrefix: string, format: 'xlsx' | 'csv'): string {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'Data');

    const exportDir = path.resolve(process.cwd(), 'exports');
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${filePrefix}_${timestamp}.${format}`;
    const filepath = path.join(exportDir, filename);

    if (format === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(ws);
      fs.writeFileSync(filepath, csv);
    } else {
      XLSX.writeFile(wb, filepath);
    }

    logger.info(`Exported ${data.length} rows to ${filepath}`);
    return filepath;
  }
}

export const exportService = new ExportService();
