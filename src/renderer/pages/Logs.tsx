// ============================================================
// Logs Page — SMS Logs with filters + export
// ============================================================
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { SmsLog } from '../../shared/types';

interface LogsProps {
  showToast: (type: string, message: string) => void;
}

const Logs: React.FC<LogsProps> = ({ showToast }) => {
  const [logs, setLogs] = useState<SmsLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 50;

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const filters: Record<string, string> = {
        limit: String(pageSize),
        offset: String(page * pageSize),
      };
      if (statusFilter) filters.status = statusFilter;
      if (dateFrom) filters.dateFrom = dateFrom;
      if (dateTo) filters.dateTo = dateTo;
      if (search) filters.search = search;

      const res = await api.getLogs(filters);
      if (res.success) {
        setLogs(res.data.logs);
        setTotal(res.data.total);
      }
    } catch {
      showToast('error', 'Failed to load logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, [statusFilter, dateFrom, dateTo, page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchLogs();
  };

  const handleExport = async (type: 'logs' | 'failed', format: 'xlsx' | 'csv') => {
    try {
      await api.exportReport(type, format);
      showToast('success', `Exported ${type} as ${format.toUpperCase()}`);
    } catch {
      showToast('error', 'Export failed');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent': return 'badge-success';
      case 'failed': return 'badge-danger';
      case 'sending': return 'badge-warning';
      case 'queued': return 'badge-info';
      default: return 'badge-neutral';
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="animate-in">
      <div className="page-header flex-between">
        <div>
          <h1>SMS Logs</h1>
          <p>Track all sent messages and their delivery status</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary btn-sm" onClick={() => handleExport('logs', 'xlsx')} id="btn-export-logs">
            📥 Export All
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => handleExport('failed', 'xlsx')} id="btn-export-failed">
            📥 Export Failed
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="filters-bar">
        <select
          className="form-select"
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(0); }}
          id="filter-status"
        >
          <option value="">All Status</option>
          <option value="sent">✅ Sent</option>
          <option value="failed">❌ Failed</option>
          <option value="queued">⏳ Queued</option>
          <option value="sending">🔄 Sending</option>
        </select>

        <input
          type="date"
          className="form-input"
          value={dateFrom}
          onChange={e => { setDateFrom(e.target.value); setPage(0); }}
          placeholder="From"
          id="filter-date-from"
        />

        <input
          type="date"
          className="form-input"
          value={dateTo}
          onChange={e => { setDateTo(e.target.value); setPage(0); }}
          placeholder="To"
          id="filter-date-to"
        />

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            className="form-input"
            placeholder="Search by phone, name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            id="filter-search"
          />
          <button type="submit" className="btn btn-secondary btn-sm">🔍</button>
        </form>

        <span className="text-muted" style={{ fontSize: 'var(--font-sm)' }}>
          {total} results
        </span>
      </div>

      {/* Logs Table */}
      {loading ? (
        <div className="flex-center" style={{ padding: '60px' }}>
          <span className="loading-spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : logs.length > 0 ? (
        <>
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Contact</th>
                  <th>Phone</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Retries</th>
                  <th>Sent At</th>
                  <th>Response</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id}>
                    <td>{log.contact_name || '—'}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 'var(--font-xs)' }}>{log.phone_number}</td>
                    <td style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.message}
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadge(log.status)}`}>{log.status}</span>
                    </td>
                    <td>{log.retry_count}</td>
                    <td style={{ fontSize: 'var(--font-xs)', whiteSpace: 'nowrap' }}>
                      {log.sent_at ? new Date(log.sent_at).toLocaleString() : '—'}
                    </td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--font-xs)' }}>
                      {log.provider_response || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex-between mt-4">
              <span className="text-muted" style={{ fontSize: 'var(--font-sm)' }}>
                Page {page + 1} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>
                  ← Prev
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>
                  Next →
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon">📜</div>
          <p className="empty-state-text">No SMS logs found</p>
        </div>
      )}
    </div>
  );
};

export default Logs;
