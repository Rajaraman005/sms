"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================
// Template Controller — CRUD + Preview endpoints
// ============================================================
const express_1 = require("express");
const template_service_1 = require("../services/template.service");
const router = (0, express_1.Router)();
// Get all templates
router.get('/', (_req, res) => {
    try {
        const templates = template_service_1.templateService.getAll();
        res.json({ success: true, data: templates });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Get single template
router.get('/:id', (req, res) => {
    try {
        const template = template_service_1.templateService.getById(parseInt(req.params.id));
        if (!template) {
            res.status(404).json({ success: false, error: 'Template not found' });
            return;
        }
        res.json({ success: true, data: template });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Create template
router.post('/', (req, res) => {
    try {
        const { name, body } = req.body;
        if (!name || !body) {
            res.status(400).json({ success: false, error: 'Name and body are required' });
            return;
        }
        const template = template_service_1.templateService.create(name, body);
        res.status(201).json({ success: true, data: template });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Update template
router.put('/:id', (req, res) => {
    try {
        const { name, body } = req.body;
        const template = template_service_1.templateService.update(parseInt(req.params.id), name, body);
        if (!template) {
            res.status(404).json({ success: false, error: 'Template not found' });
            return;
        }
        res.json({ success: true, data: template });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Delete template
router.delete('/:id', (req, res) => {
    try {
        const deleted = template_service_1.templateService.delete(parseInt(req.params.id));
        if (!deleted) {
            res.status(404).json({ success: false, error: 'Template not found' });
            return;
        }
        res.json({ success: true, message: 'Template deleted' });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
// Preview template
router.post('/preview', (req, res) => {
    try {
        const { body: templateBody, sampleData } = req.body;
        const preview = template_service_1.templateService.previewMessage(templateBody, sampleData);
        res.json({ success: true, data: { preview } });
    }
    catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
exports.default = router;
