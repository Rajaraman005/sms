// ============================================================
// Login Page — Premium glassmorphism login
// ============================================================
import React, { useState } from "react";
import { api } from "../services/api";
import bgImage from "../../signup img.jpg";
import "./Auth.css";

interface LoginProps {
  onLogin: (token: string, user: { username: string; role: string; name?: string }) => void;
  onNavigateSignup: () => void;
  onNavigateVerify: (email: string) => void;
}

const Login: React.FC<LoginProps> = ({
  onLogin,
  onNavigateSignup,
  onNavigateVerify,
}) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await api.login(username, password);
      if (result.success && result.data) {
        onLogin(result.data.token, result.data.user);
      } else {
        setError(result.error || "Login failed");
      }
    } catch (err: any) {
      const errorData = err.response?.data;
      // Handle unverified email — redirect to verification screen
      if (errorData?.code === "EMAIL_NOT_VERIFIED") {
        onNavigateVerify(username);
        return;
      }
      setError(errorData?.error || "Connection failed. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-card">
        <div className="auth-left-pane">
          <img src={bgImage} alt="VR Technology" />
          <div className="auth-logo-overlay">
            {/* Mockup Logo (Abstract Butterfly/Infinity) */}
            <svg
              width="60"
              height="60"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 12c-2-2.5-4.5-4-7-4-3.31 0-6 2.69-6 6s2.69 6 6 6c2.5 0 5-1.5 7-4 2 2.5 4.5 4 7 4 3.31 0 6-2.69 6-6s-2.69-6-6-6c-2.5 0-5 1.5-7 4z" />
            </svg>
          </div>
        </div>

        <div className="auth-right-pane">
          <button
            className="auth-back-btn"
            onClick={onNavigateSignup}
            title="Go to Sign Up"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>

          <h1 className="auth-header" style={{ marginBottom: "24px" }}>
            Welcome Back
          </h1>

          {error && (
            <div className="login-error" style={{ marginBottom: "20px" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="auth-form-group">
              <label className="auth-label" htmlFor="login-username">
                Email Address / Username
              </label>
              <input
                id="login-username"
                type="text"
                className="auth-input"
                placeholder="Enter your email or username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                required
              />
            </div>

            <div className="auth-form-group">
              <label className="auth-label" htmlFor="login-password">
                Password
              </label>
              <div className="auth-input-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="auth-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {showPassword ? (
                      <>
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </>
                    ) : (
                      <>
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading || !username || !password}
              id="btn-login"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

            {/* <p style={{ textAlign: 'center', marginTop: '16px', color: '#999', fontSize: '13px' }}>
              Default: admin / admin123
            </p> */}

            <div style={{ textAlign: "center", marginTop: "32px" }}>
              <p className="auth-subtitle" style={{ marginBottom: 0 }}>
                Don't have an account?{" "}
                <button type="button" onClick={onNavigateSignup}>
                  Sign up
                </button>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
