// ============================================================
// Template Service — Multi-tenant (user_id scoped)
// ============================================================
import Handlebars from 'handlebars';
import { templateRepository } from '../repositories/template.repository';
import { Template, Contact } from '../../shared/types';
import logger from '../utils/logger';

export class TemplateService {
  async getAll(userId: number): Promise<Template[]> {
    return templateRepository.findAll(userId);
  }

  async getById(id: number, userId: number): Promise<Template | null> {
    return templateRepository.findById(id, userId);
  }

  async create(userId: number, name: string, body: string): Promise<Template> {
    const variables = this.extractVariables(body);
    const template = await templateRepository.create(userId, name, body, variables);
    logger.info(`Template created: "${name}" by user ${userId}`);
    return template;
  }

  async update(id: number, userId: number, name: string, body: string): Promise<Template | null> {
    const variables = this.extractVariables(body);
    const template = await templateRepository.update(id, userId, name, body, variables);
    logger.info(`Template updated: id=${id} by user ${userId}`);
    return template;
  }

  async delete(id: number, userId: number): Promise<boolean> {
    const result = await templateRepository.delete(id, userId);
    if (result) logger.info(`Template deleted: id=${id} by user ${userId}`);
    return result;
  }

  async count(userId: number): Promise<number> {
    return templateRepository.count(userId);
  }

  renderMessage(template: Template, contact: Contact): string {
    try {
      const compiled = Handlebars.compile(template.body);
      return compiled({
        name: contact.name,
        vehicle: contact.vehicle_number,
        start_date: contact.start_date,
        end_date: contact.end_date,
        phone: contact.phone_number,
      });
    } catch (error) {
      logger.error(`Template rendering failed for template ${template.id}`, { error });
      throw new Error(`Failed to render template: ${(error as Error).message}`);
    }
  }

  previewMessage(templateBody: string, sampleData?: Record<string, string>): string {
    const defaults: Record<string, string> = {
      name: 'John Doe',
      vehicle: 'TN01AB1234',
      start_date: '2025-01-01',
      end_date: '2026-03-15',
      phone: '+919876543210',
    };

    try {
      const compiled = Handlebars.compile(templateBody);
      return compiled({ ...defaults, ...sampleData });
    } catch (error) {
      return `Error: ${(error as Error).message}`;
    }
  }

  private extractVariables(body: string): string[] {
    const regex = /\{\{(\w+)\}\}/g;
    const variables: Set<string> = new Set();
    let match;
    while ((match = regex.exec(body)) !== null) {
      variables.add(match[1]);
    }
    return Array.from(variables);
  }
}

export const templateService = new TemplateService();
