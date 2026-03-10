// ============================================================
// Signup Page — Exact Redesign Split Layout
// ============================================================
import React, { useState } from "react";
import { api } from "../services/api";
import { SignupRequest } from "../../shared/types";
import bgImage from "../../signup img.jpg";
import "./Auth.css";

interface SignupProps {
  onSignupSuccess: (email: string) => void;
  onNavigateLogin: () => void;
}

const Signup: React.FC<SignupProps> = ({
  onSignupSuccess,
  onNavigateLogin,
}) => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!termsAccepted) {
      setError("You must agree to the Terms & Conditions");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);

    try {
      const submitData: SignupRequest = {
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email,
        username: formData.email,
        phone_number: "",
        password: formData.password,
        confirm_password: formData.password,
      };

      const result = await api.signup(submitData);

      if (result.success) {
        // Navigate to email verification screen
        onSignupSuccess(formData.email);
      } else {
        setError(result.error || "Signup failed");
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          "Connection failed. Is the server running?",
      );
    } finally {
      setLoading(false);
    }
  };

  const isFormValid =
    formData.firstName && formData.email && formData.password && termsAccepted;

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
          <button className="auth-back-btn" onClick={onNavigateLogin}>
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
            Create an Account
          </h1>

          {error && (
            <div className="login-error" style={{ marginBottom: "20px" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="auth-form-grid">
              <div>
                <label className="auth-label">First Name</label>
                <input
                  name="firstName"
                  type="text"
                  className="auth-input"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label className="auth-label">Last Name</label>
                <input
                  name="lastName"
                  type="text"
                  className="auth-input"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="auth-form-group">
              <label className="auth-label">Email Address</label>
              <input
                name="email"
                type="email"
                className="auth-input"
                placeholder="Email Address"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="auth-form-group">
              <label className="auth-label">Password</label>
              <div className="auth-input-wrapper">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="auth-input"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {/* Eye Icon */}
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
            <div className="auth-terms">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
              />
              <span>
                I agree to the <a href="#">Terms & Condition</a>
              </span>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading || !isFormValid}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>

            <div style={{ textAlign: "center", marginTop: "32px" }}>
              <p className="auth-subtitle" style={{ marginBottom: 0 }}>
                Already have an account?{" "}
                <button type="button" onClick={onNavigateLogin}>
                  Log in
                </button>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Signup;
