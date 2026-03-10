"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// SMS Controller — Queue SMS, get status, send
// ============================================================
const express_1 = require("express");
const queue_service_1 = require("../services/queue.service");
const template_service_1 = require("../services/template.service");
const sms_service_1 = require("../services/sms.service");
const contacts_repository_1 = require("../repositories/contacts.repository");
const router = (0, express_1.Router)();
// Queue SMS for sending
router.post('/send', (req, res) => {
    try {
        const { contact_ids, template_id, schedule_at } = req.body;
        if (!contact_ids || contact_ids.length === 0) {
            res.status(400).json({ success: false, error: 'No contacts selected' });
            return;
        }
        if (!template_id) {
            res.status(400).json({ success: false, error: 'Template is required' });
            return;
        }
        const template = template_service_1.templateService.getById(template_id);
        if (!template) {
            res.status(404).json({ success: false, error: 'Template not found' });
            return;
        }
        const contacts = contacts_repository_1.contactsRepository.findByIds(contact_ids);
        if (contacts.length === 0) {
            res.status(404).json({ success: false, error: 'No valid contacts found' });
            return;
        }
        // Generate messages and enqueue
        const queueItems = contacts.map(contact => ({
            contact_id: contact.id,
            template_id: template.id,
            phone_number: contact.phone_number,
            message: template_service_1.templateService.renderMessage(template, contact),
            status: 'queued',
            retry_count: 0,
            max_retries: 3,
            scheduled_at: schedule_at || null,
        }));
        const ids = queue_service_1.queueService.enqueue(queueItems);
        res.json({
            success: true,
            data: {
                queued: ids.length,
                skipped_duplicates: contacts.length - ids.length,
                scheduled: !!schedule_at,
            },
        });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Get queue status
router.get('/queue-status', (_req, res) => {
    try {
        const status = queue_service_1.queueService.getStatus();
        res.json({ success: true, data: status });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Test MSG91 connection
router.post('/test-connection', async (_req, res) => {
    try {
        const result = await sms_service_1.smsService.testConnection();
        res.json({ success: true, data: result });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Preview SMS for specific contacts
router.post('/preview', (req, res) => {
    try {
        const { contact_ids, template_id } = req.body;
        const template = template_service_1.templateService.getById(template_id);
        if (!template) {
            res.status(404).json({ success: false, error: 'Template not found' });
            return;
        }
        const contacts = contacts_repository_1.contactsRepository.findByIds(contact_ids.slice(0, 5)); // Preview max 5
        const previews = contacts.map(contact => ({
            name: contact.name,
            phone: contact.phone_number,
            vehicle: contact.vehicle_number,
            message: template_service_1.templateService.renderMessage(template, contact),
        }));
        res.json({ success: true, data: previews });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
exports.default = router;
