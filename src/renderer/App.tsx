// ============================================================
// App Component — Router + Layout
// ============================================================
import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Signup from './pages/Signup';
import EmailVerification from './pages/EmailVerification';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Templates from './pages/Templates';
import Logs from './pages/Logs';
import Settings from './pages/Settings';

interface AuthUser {
  username: string;
  role: string;
  name?: string;
}

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authView, setAuthView] = useState<'login' | 'signup' | 'verify-email'>('login');
  const [verificationEmail, setVerificationEmail] = useState('');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activePage, setActivePage] = useState('dashboard');
  const [toasts, setToasts] = useState<{ id: number; type: string; message: string }[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const savedUser = localStorage.getItem('auth_user');
    if (token && savedUser) {
      setIsAuthenticated(true);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (token: string, userData: AuthUser) => {
    localStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(userData));
    setIsAuthenticated(true);
    setUser(userData);
    showToast('success', `Welcome back, ${userData.username}!`);
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setIsAuthenticated(false);
    setUser(null);
    setActivePage('dashboard');
  };

  const showToast = useCallback((type: string, message: string) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  if (!isAuthenticated) {
    if (authView === 'verify-email') {
      return (
        <EmailVerification
          email={verificationEmail}
          onVerified={(token, userData) => {
            // OTP verification returns token + user — auto‑login
            if (token && userData) {
              handleLogin(token, userData);
            } else {
              showToast('success', 'Email verified! Please log in.');
              setAuthView('login');
            }
          }}
          onNavigateLogin={() => setAuthView('login')}
        />
      );
    }
    if (authView === 'signup') {
      return (
        <Signup 
          onSignupSuccess={(email: string) => {
            setVerificationEmail(email);
            setAuthView('verify-email');
          }}
          onNavigateLogin={() => setAuthView('login')} 
        />
      );
    }
    return (
      <Login 
        onLogin={handleLogin} 
        onNavigateSignup={() => setAuthView('signup')}
        onNavigateVerify={(email: string) => {
          setVerificationEmail(email);
          setAuthView('verify-email');
        }}
      />
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard showToast={showToast} />;
      case 'upload':
        return <Upload showToast={showToast} />;
      case 'templates':
        return <Templates showToast={showToast} />;
      case 'logs':
        return <Logs showToast={showToast} />;
      case 'settings':
      case 'settings-fast2sms':
      case 'settings-rate':
        return <Settings showToast={showToast} activeTab={activePage} />;
      default:
        return <Dashboard showToast={showToast} />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLogout={handleLogout}
      />
      <main className="main-content">
        {renderPage()}
      </main>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              <span>{toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : 'ℹ️'}</span>
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;
