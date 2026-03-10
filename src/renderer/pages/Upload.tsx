// ============================================================
// Upload Page — Excel Upload + Preview + Send SMS
// ============================================================
import React, { useState, useRef, useEffect } from 'react';
import { api } from '../services/api';
import { Contact, Template, ContactValidation } from '../../shared/types';

interface UploadProps {
  showToast: (type: string, message: string) => void;
}

const Upload: React.FC<UploadProps> = ({ showToast }) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [validations, setValidations] = useState<ContactValidation[]>([]);
  const [uploadStats, setUploadStats] = useState<{ total: number; valid: number; invalid: number; duplicates: number } | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [previews, setPreviews] = useState<any[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [saved, setSaved] = useState(false);
  const [scheduleAt, setScheduleAt] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.getTemplates().then(res => {
      if (res.success) setTemplates(res.data);
    });
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
      handleUpload(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      setFile(e.dataTransfer.files[0]);
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async (f: File) => {
    setUploading(true);
    setSaved(false);
    setPreviews([]);
    try {
      const result = await api.uploadExcel(f);
      if (result.success) {
        setContacts(result.data.contacts);
        setValidations(result.data.validations);
        setUploadStats({
          total: result.data.total,
          valid: result.data.valid,
          invalid: result.data.invalid,
          duplicates: result.data.duplicates,
        });
        showToast('success', `Parsed ${result.data.total} rows: ${result.data.valid} valid`);
      } else {
        showToast('error', result.error || 'Upload failed');
      }
    } catch (err: any) {
      showToast('error', err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      const result = await api.saveContacts(contacts);
      if (result.success && result.data.ids) {
        setSaved(true);
        // Update local contacts with the new database IDs so we can send SMS to them
        const savedContacts = contacts.map((c, i) => ({ ...c, id: result.data.ids[i] }));
        setContacts(savedContacts);
        showToast('success', `Saved ${result.data.saved} contacts to database`);
      }
    } catch (err: any) {
      showToast('error', 'Failed to save contacts');
    }
  };

  const handlePreview = async () => {
    if (!selectedTemplate || contacts.length === 0) return;
    try {
      const ids = contacts.slice(0, 5).map(c => c.id).filter(Boolean);
      if (ids.length === 0) {
        // Show template preview with sample data
        const tpl = templates.find(t => t.id === selectedTemplate);
        if (tpl) {
          const res = await api.previewTemplate(tpl.body);
          if (res.success) {
            setPreviews([{ name: 'Sample', phone: '+919876543210', message: res.data.preview }]);
            setShowPreview(true);
          }
        }
        return;
      }
      const result = await api.previewSms(ids, selectedTemplate);
      if (result.success) {
        setPreviews(result.data);
        setShowPreview(true);
      }
    } catch (err) {
      showToast('error', 'Preview failed');
    }
  };

  const handleSend = async () => {
    if (!selectedTemplate || contacts.length === 0) return;
    setSending(true);
    try {
      const ids = contacts.map(c => c.id).filter(Boolean);
      const result = await api.sendSms(ids, selectedTemplate, scheduleAt || undefined);
      if (result.success) {
        showToast('success', `Queued ${result.data.queued} messages for sending${scheduleAt ? ' (scheduled)' : ''}`);
        if (result.data.skipped_duplicates > 0) {
          showToast('info', `${result.data.skipped_duplicates} duplicates skipped`);
        }
      }
    } catch (err: any) {
      showToast('error', err.response?.data?.error || 'Failed to send SMS');
    } finally {
      setSending(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setContacts([]);
    setValidations([]);
    setUploadStats(null);
    setSaved(false);
    setPreviews([]);
    setShowPreview(false);
    setScheduleAt('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1>Upload Excel</h1>
        <p>Upload customer data and send SMS notifications</p>
      </div>

      {/* Upload Zone */}
      {!uploadStats && (
        <div
          className={`upload-zone ${dragActive ? 'active' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv,.xls"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
            id="file-upload"
          />
          {uploading ? (
            <>
              <div className="loading-spinner" style={{ width: 48, height: 48, marginBottom: 16 }} />
              <div className="upload-zone-text">Parsing file...</div>
            </>
          ) : (
            <>
              <div className="upload-zone-icon">📄</div>
              <div className="upload-zone-text">
                Drag & drop your Excel file here, or <strong>click to browse</strong>
              </div>
              <div className="upload-zone-hint">Supports .xlsx, .csv, .xls (max 50MB)</div>
            </>
          )}
        </div>
      )}

      {/* Upload Stats */}
      {uploadStats && (
        <>
          <div className="stats-grid mb-6">
            <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #74b9ff, #0984e3)' } as any}>
              <div className="stat-value">{uploadStats.total}</div>
              <div className="stat-label">Total Rows</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #00d2a0, #00b894)' } as any}>
              <div className="stat-value">{uploadStats.valid}</div>
              <div className="stat-label">Valid</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #ff6b6b, #ee5a5a)' } as any}>
              <div className="stat-value">{uploadStats.invalid}</div>
              <div className="stat-label">Invalid</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #ffa94d, #ff9f43)' } as any}>
              <div className="stat-value">{uploadStats.duplicates}</div>
              <div className="stat-label">Duplicates</div>
            </div>
          </div>

          {/* Validation Errors */}
          {validations.filter(v => v.severity === 'error').length > 0 && (
            <div className="card mb-6">
              <div className="card-header">
                <span className="card-title">⚠️ Validation Issues</span>
                <span className="badge badge-danger">{validations.filter(v => v.severity === 'error').length} errors</span>
              </div>
              <div className="data-table-wrapper" style={{ maxHeight: 200, overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr><th>Row</th><th>Field</th><th>Issue</th><th>Severity</th></tr>
                  </thead>
                  <tbody>
                    {validations.slice(0, 20).map((v, i) => (
                      <tr key={i}>
                        <td>{v.row}</td>
                        <td>{v.field}</td>
                        <td>{v.message}</td>
                        <td><span className={`badge badge-${v.severity === 'error' ? 'danger' : 'warning'}`}>{v.severity}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Contacts Preview Table */}
          {contacts.length > 0 && (
            <div className="card mb-6">
              <div className="card-header">
                <span className="card-title">📋 Data Preview ({contacts.length} contacts)</span>
                <div className="flex gap-2">
                  {!saved && (
                    <button className="btn btn-primary btn-sm" onClick={handleSave} id="btn-save-contacts">
                      💾 Save to Database
                    </button>
                  )}
                  {saved && <span className="badge badge-success">✅ Saved</span>}
                  <button className="btn btn-secondary btn-sm" onClick={handleReset}>🔄 New Upload</button>
                </div>
              </div>
              <div className="data-table-wrapper" style={{ maxHeight: 300, overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Vehicle</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contacts.slice(0, 50).map((c, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{c.name}</td>
                        <td>{c.phone_number}</td>
                        <td>{c.vehicle_number}</td>
                        <td>{c.start_date}</td>
                        <td>{c.end_date}</td>
                        <td>
                          <span className={`badge ${c.status === 'expired' ? 'badge-danger' : c.status === 'expiring' ? 'badge-warning' : 'badge-success'}`}>
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {contacts.length > 50 && (
                <p className="text-muted" style={{ padding: '12px', textAlign: 'center', fontSize: 'var(--font-sm)' }}>
                  Showing 50 of {contacts.length} contacts
                </p>
              )}
            </div>
          )}

          {/* Send SMS Section */}
          {saved && contacts.length > 0 && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">📩 Send SMS</span>
              </div>
              <div className="two-col">
                <div>
                  <div className="form-group">
                    <label className="form-label">Select Template</label>
                    <select
                      className="form-select"
                      value={selectedTemplate || ''}
                      onChange={e => setSelectedTemplate(Number(e.target.value))}
                      id="select-template"
                    >
                      <option value="">Choose a template...</option>
                      {templates.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Schedule (Optional)</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={scheduleAt}
                      onChange={e => setScheduleAt(e.target.value)}
                      id="schedule-input"
                    />
                    <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginTop: 4 }}>
                      Leave empty to send immediately
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      className="btn btn-secondary"
                      onClick={handlePreview}
                      disabled={!selectedTemplate}
                      id="btn-preview-sms"
                    >
                      👁️ Preview
                    </button>
                    <button
                      className="btn btn-success btn-lg"
                      onClick={handleSend}
                      disabled={!selectedTemplate || sending}
                      id="btn-send-sms"
                    >
                      {sending ? <span className="loading-spinner" /> : '🚀'}
                      {sending ? 'Sending...' : `Send to ${contacts.length} Contacts`}
                    </button>
                  </div>
                </div>

                {/* SMS Preview */}
                <div>
                  {showPreview && previews.length > 0 && (
                    <div>
                      <label className="form-label">SMS Preview</label>
                      {previews.map((p, i) => (
                        <div key={i} className="template-preview mb-4">
                          <div style={{ marginBottom: 8 }}>
                            <strong>{p.name}</strong> — {p.phone}
                          </div>
                          {p.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Upload;
