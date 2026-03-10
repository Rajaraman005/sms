// ============================================================
// Sidebar Component — Navigation
// ============================================================
import React from 'react';

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  user: { username: string; role: string; name?: string } | null;
  onLogout: () => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"></rect><rect x="14" y="3" width="7" height="5" rx="1"></rect><rect x="14" y="12" width="7" height="9" rx="1"></rect><rect x="3" y="16" width="7" height="5" rx="1"></rect></svg>, section: 'MAIN' },
  { id: 'upload', label: 'Upload Excel', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="M12 18v-6"></path><path d="m9 15 3-3 3 3"></path></svg>, section: 'MAIN' },
  { id: 'templates', label: 'Templates', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><line x1="10" y1="9" x2="8" y2="9"></line></svg>, section: 'SMS' },
  { id: 'logs', label: 'SMS Logs', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"></path><path d="M19 17V5a2 2 0 0 0-2-2H4"></path><path d="M15 8h-5"></path><path d="M15 12h-5"></path></svg>, section: 'SMS' },
  { id: 'settings', label: 'Settings', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>, section: 'SYSTEM' },
];

const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate, user, onLogout }) => {
  const sections = [...new Set(navItems.map(item => item.section))];
  
  // Extract first name or fallback to part of email
  const userFirstName = user?.name ? user.name.split(' ')[0] : (user?.username?.split('@')[0] || 'User');
  const userEmail = user?.username || 'user@example.com';
  
  const isSettings = activePage.startsWith('settings');

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        {isSettings ? (
          <button 
            className="btn btn-secondary" 
            style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'flex-start', padding: '10px 16px', border: 'none', background: 'var(--bg-glass)', color: 'var(--text-primary)', fontSize: '15px', fontWeight: 600, borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
            onClick={() => onNavigate('dashboard')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
            Back to Main
          </button>
        ) : (
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
            </div>
            <div>
              <div className="sidebar-logo-text">SMS Desktop</div>
              <div className="sidebar-logo-badge">Enterprise</div>
            </div>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {isSettings ? (
          <>
            <div className="sidebar-section">
              <span className="sidebar-section-title">SETTINGS</span>
            </div>
            <button
              className={`nav-item ${activePage === 'settings' || activePage === 'settings-fast2sms' ? 'active' : ''}`}
              onClick={() => onNavigate('settings-fast2sms')}
            >
              <span className="nav-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
              </span>
              <span>Fast2SMS API</span>
            </button>
            <button
              className={`nav-item ${activePage === 'settings-rate' ? 'active' : ''}`}
              onClick={() => onNavigate('settings-rate')}
            >
              <span className="nav-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              </span>
              <span>Rate Limits & Data</span>
            </button>
          </>
        ) : (
          sections.map(section => (
            <React.Fragment key={section}>
              <div className="sidebar-section">
                <span className="sidebar-section-title">{section}</span>
              </div>
              {navItems
                .filter(item => item.section === section)
                .map(item => (
                  <button
                    key={item.id}
                    className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                    onClick={() => onNavigate(item.id)}
                    id={`nav-${item.id}`}
                  >
                    <span className="nav-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                ))}
            </React.Fragment>
          ))
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info" style={{ display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
          <div className="user-avatar" style={{ flexShrink: 0 }}>
            {userFirstName.charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1, overflow: 'hidden', paddingLeft: '4px' }}>
            <div className="user-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {userFirstName}
            </div>
            <div className="user-role" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '11px' }}>
              {userEmail}
            </div>
          </div>
          <button
            className="btn btn-sm btn-secondary"
            style={{ padding: '8px', flexShrink: 0, marginLeft: '8px', background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)' }}
            onClick={onLogout}
            title="Logout"
            id="btn-logout"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
