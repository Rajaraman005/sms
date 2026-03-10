"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateService = exports.TemplateService = void 0;
// ============================================================
// Template Service — SMS Template management with Handlebars
// ============================================================
const handlebars_1 = __importDefault(require("handlebars"));
const template_repository_1 = require("../repositories/template.repository");
const logger_1 = __importDefault(require("../utils/logger"));
class TemplateService {
    getAll() {
        return template_repository_1.templateRepository.findAll();
    }
    getById(id) {
        return template_repository_1.templateRepository.findById(id);
    }
    create(name, body) {
        const variables = this.extractVariables(body);
        const template = template_repository_1.templateRepository.create(name, body, variables);
        logger_1.default.info(`Template created: "${name}" with variables: ${variables.join(', ')}`);
        return template;
    }
    update(id, name, body) {
        const variables = this.extractVariables(body);
        const template = template_repository_1.templateRepository.update(id, name, body, variables);
        logger_1.default.info(`Template updated: id=${id}, name="${name}"`);
        return template;
    }
    delete(id) {
        const result = template_repository_1.templateRepository.delete(id);
        if (result) {
            logger_1.default.info(`Template deleted: id=${id}`);
        }
        return result;
    }
    count() {
        return template_repository_1.templateRepository.count();
    }
    /**
     * Render a template with Handlebars for a contact
     */
    renderMessage(template, contact) {
        try {
            const compiled = handlebars_1.default.compile(template.body);
            return compiled({
                name: contact.name,
                vehicle: contact.vehicle_number,
                start_date: contact.start_date,
                end_date: contact.end_date,
                phone: contact.phone_number,
            });
        }
        catch (error) {
            logger_1.default.error(`Template rendering failed for template ${template.id}`, { error });
            throw new Error(`Failed to render template: ${error.message}`);
        }
    }
    /**
     * Preview a template with sample data
     */
    previewMessage(templateBody, sampleData) {
        const defaults = {
            name: 'John Doe',
            vehicle: 'TN01AB1234',
            start_date: '2025-01-01',
            end_date: '2026-03-15',
            phone: '+919876543210',
        };
        try {
            const compiled = handlebars_1.default.compile(templateBody);
            return compiled({ ...defaults, ...sampleData });
        }
        catch (error) {
            return `Error: ${error.message}`;
        }
    }
    /**
     * Extract {{variable}} names from template body
     */
    extractVariables(body) {
        const regex = /\{\{(\w+)\}\}/g;
        const variables = new Set();
        let match;
        while ((match = regex.exec(body)) !== null) {
            variables.add(match[1]);
        }
        return Array.from(variables);
    }
}
exports.TemplateService = TemplateService;
exports.templateService = new TemplateService();
