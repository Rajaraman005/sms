// ============================================================
// Dashboard Page — Stats + Charts + Queue Monitor
// ============================================================
import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { api } from '../services/api';
import { getSupabaseClient, initSupabaseClient } from '../utils/supabase';
import { DashboardStats, QueueStatus, DailySmsStat } from '../../shared/types';

interface DashboardProps {
  showToast: (type: string, message: string) => void;
}

const COLORS = ['#6c5ce7', '#00d2a0', '#ff6b6b', '#ffa94d', '#74b9ff'];

const Dashboard: React.FC<DashboardProps> = ({ showToast }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<DailySmsStat[]>([]);
  const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [statsRes, chartRes, queueRes] = await Promise.all([
        api.getDashboardStats(),
        api.getDashboardChart(7),
        api.getQueueStatus(),
      ]);

      if (statsRes.success) setStats(statsRes.data);
      if (chartRes.success) setChartData(chartRes.data);
      if (queueRes.success) setQueueStatus(queueRes.data);
    } catch (error: any) {
      showToast('error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchData();

    // Setup Realtime if Supabase is configured
    const setupRealtime = async () => {
      try {
        const settings = await api.getSettings();
        if (settings.success && settings.data.supabase_url && settings.data.supabase_anon_key) {
          const supabase = initSupabaseClient(settings.data.supabase_url, settings.data.supabase_anon_key);
          
          if (supabase) {
            // Subscribe to queue changes
            const queueSub = supabase
              .channel('dashboard-queue')
              .on('postgres_changes', { event: '*', schema: 'public', table: 'sms_queue' }, () => {
                api.getQueueStatus().then(res => { if (res.success) setQueueStatus(res.data); });
              })
              .subscribe();

            // Subscribe to log changes for stats
            const logsSub = supabase
              .channel('dashboard-logs')
              .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sms_logs' }, () => {
                api.getDashboardStats().then(res => { if (res.success) setStats(res.data); });
                api.getDashboardChart(7).then(res => { if (res.success) setChartData(res.data); });
              })
              .subscribe();

            return () => {
              supabase.removeChannel(queueSub);
              supabase.removeChannel(logsSub);
            };
          }
        }
      } catch (err) {
        // Fallback to polling if realtime setup fails
        console.warn('Supabase realtime setup failed, falling back to polling');
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
      }
      
      // Fallback polling if no Supabase config
      const interval = setInterval(fetchData, 5000);
      return () => clearInterval(interval);
    };

    const cleanupPromise = setupRealtime();
    
    return () => {
      cleanupPromise.then(cleanup => {
        if (typeof cleanup === 'function') cleanup();
      });
    };
  }, []);

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '50vh' }}>
        <span className="loading-spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  const pieData = stats ? [
    { name: 'Sent', value: stats.sms_sent_today, color: '#00d2a0' },
    { name: 'Failed', value: stats.sms_failed, color: '#ff6b6b' },
    { name: 'Pending', value: stats.sms_pending, color: '#ffa94d' },
  ].filter(d => d.value > 0) : [];

  return (
    <div className="animate-in">
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Real-time overview of your SMS operations</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-gradient)' } as any}>
          <div className="stat-icon">👥</div>
          <div className="stat-value">{stats?.total_contacts?.toLocaleString() || 0}</div>
          <div className="stat-label">Total Contacts</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #00d2a0, #00b894)' } as any}>
          <div className="stat-icon">✅</div>
          <div className="stat-value">{stats?.sms_sent_today?.toLocaleString() || 0}</div>
          <div className="stat-label">SMS Sent Today</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #ff6b6b, #ee5a5a)' } as any}>
          <div className="stat-icon">❌</div>
          <div className="stat-value">{stats?.sms_failed?.toLocaleString() || 0}</div>
          <div className="stat-label">Failed Messages</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #ffa94d, #ff9f43)' } as any}>
          <div className="stat-icon">⏳</div>
          <div className="stat-value">{stats?.sms_pending?.toLocaleString() || 0}</div>
          <div className="stat-label">Pending Queue</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'linear-gradient(135deg, #74b9ff, #0984e3)' } as any}>
          <div className="stat-icon">📝</div>
          <div className="stat-value">{stats?.templates_count?.toLocaleString() || 0}</div>
          <div className="stat-label">Templates</div>
        </div>
      </div>

      {/* Queue Monitor */}
      {queueStatus && queueStatus.total > 0 && (
        <div className="card queue-monitor mb-6">
          <div className="card-header">
            <span className="card-title">📡 Queue Monitor</span>
            <span className="badge badge-info">{queueStatus.progress}% Complete</span>
          </div>
          <div className="progress-bar mb-4">
            <div className="progress-bar-fill" style={{ width: `${queueStatus.progress}%` }} />
          </div>
          <div className="queue-stats">
            <div className="queue-stat">
              <div className="queue-stat-value">{queueStatus.total}</div>
              <div className="queue-stat-label">Total</div>
            </div>
            <div className="queue-stat">
              <div className="queue-stat-value text-info">{queueStatus.queued}</div>
              <div className="queue-stat-label">Queued</div>
            </div>
            <div className="queue-stat">
              <div className="queue-stat-value text-warning">{queueStatus.sending}</div>
              <div className="queue-stat-label">Sending</div>
            </div>
            <div className="queue-stat">
              <div className="queue-stat-value text-success">{queueStatus.sent}</div>
              <div className="queue-stat-label">Sent</div>
            </div>
            <div className="queue-stat">
              <div className="queue-stat-value text-danger">{queueStatus.failed}</div>
              <div className="queue-stat-label">Failed</div>
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="charts-grid">
        <div className="card">
          <div className="card-header">
            <span className="card-title">📈 SMS Sent Per Day</span>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#5e5e80" fontSize={12} tickFormatter={(d) => d.slice(5)} />
                <YAxis stroke="#5e5e80" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: '#1a1a3e',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '10px',
                    color: '#f0f0ff',
                  }}
                />
                <Bar dataKey="sent" fill="#6c5ce7" radius={[6, 6, 0, 0]} />
                <Bar dataKey="failed" fill="#ff6b6b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <p className="empty-state-text">No data yet. Start sending SMS to see charts!</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">🎯 Success vs Failure</span>
          </div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#1a1a3e',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '10px',
                    color: '#f0f0ff',
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🎯</div>
              <p className="empty-state-text">No SMS data to display</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
