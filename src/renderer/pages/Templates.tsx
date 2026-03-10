// ============================================================
// Templates Page — CRUD + Preview with Handlebars variables
// ============================================================
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Template } from '../../shared/types';

interface TemplatesProps {
  showToast: (type: string, message: string) => void;
}

const AVAILABLE_VARIABLES = ['name', 'vehicle', 'start_date', 'end_date', 'phone'];

const Templates: React.FC<TemplatesProps> = ({ showToast }) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formName, setFormName] = useState('');
  const [formBody, setFormBody] = useState('');
  const [preview, setPreview] = useState('');

  const fetchTemplates = async () => {
    try {
      const res = await api.getTemplates();
      if (res.success) setTemplates(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTemplates(); }, []);

  const handlePreview = async (body: string) => {
    try {
      const res = await api.previewTemplate(body);
      if (res.success) setPreview(res.data.preview);
    } catch { setPreview('Error generating preview'); }
  };

  const handleSave = async () => {
    if (!formName || !formBody) {
      showToast('error', 'Name and body are required');
      return;
    }

    try {
      if (editingId) {
        await api.updateTemplate(editingId, formName, formBody);
        showToast('success', 'Template updated');
      } else {
        await api.createTemplate(formName, formBody);
        showToast('success', 'Template created');
      }
      setShowModal(false);
      setEditingId(null);
      setFormName('');
      setFormBody('');
      setPreview('');
      fetchTemplates();
    } catch (err: any) {
      showToast('error', 'Failed to save template');
    }
  };

  const handleEdit = (template: Template) => {
    setEditingId(template.id);
    setFormName(template.name);
    setFormBody(template.body);
    setPreview('');
    setShowModal(true);
    handlePreview(template.body);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this template?')) return;
    try {
      await api.deleteTemplate(id);
      showToast('success', 'Template deleted');
      fetchTemplates();
    } catch {
      showToast('error', 'Failed to delete template');
    }
  };

  const insertVariable = (variable: string) => {
    setFormBody(prev => prev + `{{${variable}}}`);
  };

  const openNew = () => {
    setEditingId(null);
    setFormName('');
    setFormBody('');
    setPreview('');
    setShowModal(true);
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '50vh' }}>
        <span className="loading-spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <div className="animate-in">
      <div className="page-header flex-between">
        <div>
          <h1>Templates</h1>
          <p>Manage SMS message templates with dynamic variables</p>
        </div>
        <button className="btn btn-primary" onClick={openNew} id="btn-new-template">
          ➕ New Template
        </button>
      </div>

      {/* Template Grid */}
      {templates.length > 0 ? (
        <div className="template-grid">
          {templates.map(t => {
            const variables = (() => { try { return JSON.parse(t.variables || '[]'); } catch { return []; } })();
            return (
              <div key={t.id} className="card">
                <div className="card-header">
                  <span className="card-title">{t.name}</span>
                  <div className="flex gap-2">
                    <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(t)}>✏️</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}>🗑️</button>
                  </div>
                </div>
                <div className="template-preview" style={{ fontSize: 'var(--font-sm)', maxHeight: 120, overflow: 'hidden' }}>
                  {t.body}
                </div>
                {variables.length > 0 && (
                  <div className="template-variables">
                    {variables.map((v: string) => (
                      <span key={v} className="template-var-badge">{`{{${v}}}`}</span>
                    ))}
                  </div>
                )}
                <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginTop: 12 }}>
                  Updated: {new Date(t.updated_at).toLocaleDateString()}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <p className="empty-state-text">No templates yet. Create your first template!</p>
          <button className="btn btn-primary" onClick={openNew}>➕ Create Template</button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h2 className="modal-title">{editingId ? 'Edit Template' : 'New Template'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="template-name">Template Name</label>
              <input
                id="template-name"
                type="text"
                className="form-input"
                placeholder="e.g., Certificate Expiry Reminder"
                value={formName}
                onChange={e => setFormName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Available Variables</label>
              <div className="template-variables">
                {AVAILABLE_VARIABLES.map(v => (
                  <span key={v} className="template-var-badge" onClick={() => insertVariable(v)}>
                    {`{{${v}}}`}
                  </span>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="template-body">Message Body</label>
              <textarea
                id="template-body"
                className="form-textarea"
                placeholder="Hello {{name}}, your vehicle {{vehicle}} control certificate expires on {{end_date}}..."
                value={formBody}
                onChange={e => { setFormBody(e.target.value); handlePreview(e.target.value); }}
                rows={5}
              />
            </div>

            {preview && (
              <div className="form-group">
                <label className="form-label">📱 Preview</label>
                <div className="template-preview">{preview}</div>
              </div>
            )}

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={!formName || !formBody} id="btn-save-template">
                {editingId ? 'Update Template' : 'Create Template'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Templates;
