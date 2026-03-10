// ============================================================
// Settings Page — Fast2SMS config, rate limiting, connection test
// ============================================================
// No Supabase config here — credentials live in your .env only.
// Only admin users can access this page (enforced by backend).
// ============================================================
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AppSettings } from '../../shared/types';

interface SettingsProps {
  showToast: (type: string, message: string) => void;
  activeTab?: string;
}

const Settings: React.FC<SettingsProps> = ({ showToast, activeTab = 'settings-fast2sms' }) => {
  const [settings, setSettings] = useState<AppSettings>({
    fast2sms_api_key: '',
    fast2sms_route: 'q',
    fast2sms_sender_id: '',
    fast2sms_template_id: '',
    rate_limit: '10',
    retry_count: '3',
    retry_delay_ms: '5000',
    daily_sms_limit: '500',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    api.getSettings().then(res => {
      if (res.success) setSettings(prev => ({ ...prev, ...res.data }));
    }).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateSettings(settings as any);
      showToast('success', 'Settings saved successfully');
    } catch {
      showToast('error', 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.testConnection();
      if (res.success) {
        setTestResult(res.data);
        showToast(res.data.success ? 'success' : 'error', res.data.message);
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message });
      showToast('error', 'Connection test failed');
    } finally {
      setTesting(false);
    }
  };

  const updateSetting = (key: keyof AppSettings, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleExportContacts = async (format: 'xlsx' | 'csv') => {
    try {
      await api.exportReport('contacts', format);
      showToast('success', `Contacts exported as ${format.toUpperCase()}`);
    } catch {
      showToast('error', 'Export failed');
    }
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
      <div className="page-header">
        <h1>
          {activeTab === 'settings-fast2sms' && 'Fast2SMS API'}
          {activeTab === 'settings-rate' && 'Rate Limits & Export'}
          {activeTab === 'settings' && 'Fast2SMS API'}
        </h1>
        <p>
          {activeTab === 'settings-fast2sms' && 'Configure Fast2SMS gateway settings'}
          {activeTab === 'settings-rate' && 'Configure rate limiting, daily limits, and export data'}
          {activeTab === 'settings' && 'Configure Fast2SMS gateway settings'}
        </p>
      </div>

      <div className="settings-container" style={{ maxWidth: '800px', width: '100%' }}>
        {/* Fast2SMS Configuration */}
        {(activeTab === 'settings-fast2sms' || activeTab === 'settings') && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Fast2SMS Configuration</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fast2sms-api-key">API Key</label>
            <div className="flex gap-2">
              <input
                id="fast2sms-api-key"
                type={showKey ? 'text' : 'password'}
                className="form-input"
                value={settings.fast2sms_api_key}
                onChange={e => updateSetting('fast2sms_api_key', e.target.value)}
                placeholder="Your Fast2SMS API key"
              />
              <button className="btn btn-secondary btn-sm" onClick={() => setShowKey(!showKey)}>
                {showKey ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fast2sms-route">SMS Route</label>
            <select
              id="fast2sms-route"
              className="form-select"
              value={settings.fast2sms_route}
              onChange={e => updateSetting('fast2sms_route', e.target.value)}
            >
              <option value="q">Quick SMS (Testing / Transactional)</option>
              <option value="dlt">DLT SMS (Registered Templates)</option>
            </select>
            <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginTop: 4 }}>
              Use "Quick SMS" for testing. Switch to "DLT" for production with registered templates.
            </p>
          </div>

          {settings.fast2sms_route === 'dlt' && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="fast2sms-sender-id">Sender ID</label>
                <input
                  id="fast2sms-sender-id"
                  type="text"
                  className="form-input"
                  value={settings.fast2sms_sender_id}
                  onChange={e => updateSetting('fast2sms_sender_id', e.target.value)}
                  placeholder="e.g., SMSDSK"
                  maxLength={6}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="fast2sms-template-id">DLT Template ID</label>
                <input
                  id="fast2sms-template-id"
                  type="text"
                  className="form-input"
                  value={settings.fast2sms_template_id}
                  onChange={e => updateSetting('fast2sms_template_id', e.target.value)}
                  placeholder="DLT registered template ID"
                />
              </div>
            </>
          )}

          <div className="flex gap-3">
            <button className="btn btn-secondary" onClick={handleTest} disabled={testing} id="btn-test-connection">
              {testing ? <span className="loading-spinner" /> : null}
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
          </div>

          {testResult && (
            <div className={`mt-4 ${testResult.success ? 'text-success' : 'text-danger'}`} style={{ fontSize: 'var(--font-sm)' }}>
              {testResult.success ? '✅' : '❌'} {testResult.message}
            </div>
          )}
        </div>
        )}

        {/* Rate Limiting, Daily Limits & Export */}
        {activeTab === 'settings-rate' && (
        <div>
          <div className="card mb-6">
            <div className="card-header">
              <span className="card-title">Rate Limiting & Retry</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rate-limit">Messages per second</label>
              <input
                id="rate-limit"
                type="number"
                className="form-input"
                value={settings.rate_limit}
                onChange={e => updateSetting('rate_limit', e.target.value)}
                min="1"
                max="100"
              />
              <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginTop: 4 }}>
                Fast2SMS allows up to 20/sec on most plans
              </p>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="daily-sms-limit">Daily SMS Limit (per user)</label>
              <input
                id="daily-sms-limit"
                type="number"
                className="form-input"
                value={(settings as any).daily_sms_limit || '500'}
                onChange={e => updateSetting('daily_sms_limit' as any, e.target.value)}
                min="1"
                max="100000"
              />
              <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginTop: 4 }}>
                Maximum SMS each user can send per day. Protects your wallet from overuse.
              </p>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="retry-count">Max Retries</label>
              <input
                id="retry-count"
                type="number"
                className="form-input"
                value={settings.retry_count}
                onChange={e => updateSetting('retry_count', e.target.value)}
                min="0"
                max="10"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="retry-delay">Retry Delay (ms)</label>
              <input
                id="retry-delay"
                type="number"
                className="form-input"
                value={settings.retry_delay_ms}
                onChange={e => updateSetting('retry_delay_ms', e.target.value)}
                min="1000"
                step="1000"
              />
            </div>
          </div>

          {/* Export Data */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Export Data</span>
            </div>
            <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => handleExportContacts('xlsx')}>
                Contacts (.xlsx)
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => handleExportContacts('csv')}>
                Contacts (.csv)
              </button>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Save Button */}
      <div className="mt-6" style={{ position: 'relative', zIndex: 1 }}>
        <button className="btn btn-primary btn-lg" onClick={handleSave} disabled={saving} id="btn-save-settings">
          {saving ? <span className="loading-spinner" /> : null}
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
};

export default Settings;
