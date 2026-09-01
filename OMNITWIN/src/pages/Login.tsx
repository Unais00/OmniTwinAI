import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAnalysis } from "../context/AnalysisContext";
import {
  FaEye,
  FaEyeSlash,
  FaLock,
  FaEnvelope,
  FaArrowRight,
  FaShieldAlt,
  FaWaveSquare,
  FaCogs,
  FaUser,
} from "react-icons/fa";

import "../styles/login.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

type View = "login" | "register";

const Login = () => {
  const navigate = useNavigate();
  const { clearAnalysis } = useAnalysis();

  const [view, setView] = useState<View>("login");
  const [loading, setLoading] = useState(false);

  /* ── Login state ── */
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  /* ── Register state ── */
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState(false);

  /* ── Handlers ── */
  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setLoginError(data.detail || "Invalid email or password.");
        return;
      }

      // Save user session to local storage
      try {
        if (data.user) {
          localStorage.setItem("omnitwin_user", JSON.stringify(data.user));
        }
        if (data.token) {
          localStorage.setItem("omnitwin_token", data.token);
        }
      } catch (storageErr) {
        console.error("Storage error:", storageErr);
      }

      clearAnalysis(); // wipe any previous session data
      navigate("/dashboard");
    } catch (err) {
      console.error("Login network error:", err);
      setLoginError("Unable to connect to server. Please ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRegError("");
    setRegSuccess(false);

    if (!regName.trim()) {
      setRegError("Full name is required.");
      return;
    }
    if (regPassword.length < 6) {
      setRegError("Password must be at least 6 characters.");
      return;
    }
    if (regPassword !== regConfirm) {
      setRegError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: regEmail.trim(),
          full_name: regName.trim(),
          password: regPassword,
          role: "engineer",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setRegError(data.detail || "Registration failed. Please try again.");
        return;
      }

      setRegSuccess(true);
    } catch (err) {
      console.error("Registration network error:", err);
      setRegError("Unable to connect to server. Please ensure backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const switchToLogin = () => {
    setRegError("");
    setRegSuccess(false);
    setView("login");
  };

  const switchToRegister = () => {
    setLoginError("");
    setView("register");
  };

  return (
    <div className="login-page">

      {/* =====================================================
          LEFT / BRAND PANEL  (unchanged)
      ====================================================== */}

      <section className="login-visual">

        <div className="login-visual-grid" />

        <div className="login-brand">

          <div className="login-brand-mark">
            OT
          </div>

          <div>
            <div className="login-brand-name">
              OmniTwin AI
            </div>

            <div className="login-brand-subtitle">
              Industrial Intelligence
            </div>
          </div>

        </div>


        <div className="login-visual-content">

          <div className="login-eyebrow">
            AI-POWERED MACHINE INTELLIGENCE
          </div>

          <h1>
            Understand your
            <span> machine.</span>
          </h1>

          <p>
            Monitor vibration behavior, analyze machine condition,
            and support predictive maintenance through intelligent
            machine analysis.
          </p>


          {/* Technical Visualization */}

          <div className="machine-visual">

            <div className="visual-ring visual-ring-one" />
            <div className="visual-ring visual-ring-two" />
            <div className="visual-ring visual-ring-three" />

            <div className="visual-center">
              <FaCogs />
            </div>

            <div className="visual-wave">
              <FaWaveSquare />
            </div>

          </div>


          {/* Feature indicators */}

          <div className="login-features">

            <div className="login-feature">

              <div className="login-feature-icon">
                <FaWaveSquare />
              </div>

              <div>
                <strong>Vibration Analysis</strong>
                <span>Machine signal monitoring</span>
              </div>

            </div>


            <div className="login-feature">

              <div className="login-feature-icon">
                <FaShieldAlt />
              </div>

              <div>
                <strong>Intelligent Detection</strong>
                <span>AI-assisted anomaly analysis</span>
              </div>

            </div>

          </div>

        </div>


        <div className="login-visual-footer">
          OmniTwin AI · Digital Twin &amp; Predictive Maintenance
        </div>

      </section>


      {/* =====================================================
          RIGHT / FORM PANEL
      ====================================================== */}

      <section className="login-form-section">

        <div className="login-form-wrapper">

          {/* Mobile Logo */}

          <div className="login-mobile-brand">

            <div className="login-brand-mark">
              OT
            </div>

            <div className="login-brand-name">
              OmniTwin AI
            </div>

          </div>


          {/* ── Tab toggle ── */}

          <div className="login-tabs">
            <button
              type="button"
              className={`login-tab ${view === "login" ? "login-tab--active" : ""}`}
              onClick={switchToLogin}
            >
              Sign In
            </button>

            <button
              type="button"
              className={`login-tab ${view === "register" ? "login-tab--active" : ""}`}
              onClick={switchToRegister}
            >
              Create Account
            </button>
          </div>


          {/* ═══════════════════════════════════════
              SIGN IN VIEW
          ═══════════════════════════════════════ */}

          {view === "login" && (
            <>
              <div className="login-heading">

                <div className="login-heading-label">
                  SECURE ACCESS
                </div>

                <h2>
                  Welcome back
                </h2>

                <p>
                  Sign in to access your machine monitoring dashboard.
                </p>

              </div>

              <form className="login-form" onSubmit={handleLogin}>

                {/* Email */}
                <div className="login-field">
                  <label htmlFor="login-email">
                    Email address
                  </label>

                  <div className="login-input-wrapper">
                    <FaEnvelope className="login-input-icon" />

                    <input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>


                {/* Password */}
                <div className="login-field">
                  <div className="login-label-row">
                    <label htmlFor="login-password">
                      Password
                    </label>

                    <button
                      type="button"
                      className="forgot-password"
                      onClick={() => console.log("Forgot password")}
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="login-input-wrapper">
                    <FaLock className="login-input-icon" />

                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>


                {/* Error */}
                {loginError && (
                  <div className="login-error">
                    {loginError}
                  </div>
                )}


                {/* Remember */}
                <div className="login-options">
                  <label className="remember-me">
                    <input type="checkbox" />
                    <span>Remember me</span>
                  </label>
                </div>


                {/* Submit */}
                <button type="submit" className="login-button" disabled={loading}>
                  <span>{loading ? "Signing in..." : "Sign in"}</span>
                  <FaArrowRight />
                </button>

              </form>
            </>
          )}


          {/* ═══════════════════════════════════════
              CREATE ACCOUNT VIEW
          ═══════════════════════════════════════ */}

          {view === "register" && (
            <>
              <div className="login-heading">

                <div className="login-heading-label">
                  NEW ACCOUNT
                </div>

                <h2>
                  Create account
                </h2>

                <p>
                  Register to start monitoring your machines with OmniTwin AI.
                </p>

              </div>

              {regSuccess ? (

                /* ── Success state ── */
                <div className="login-register-success">

                  <div className="login-register-success-icon">
                    <FaShieldAlt />
                  </div>

                  <div className="login-register-success-title">
                    Account created
                  </div>

                  <p className="login-register-success-body">
                    Your account has been set up. Sign in to access the platform.
                  </p>

                  <button
                    type="button"
                    className="login-button"
                    style={{ marginTop: "20px" }}
                    onClick={switchToLogin}
                  >
                    <span>Go to Sign In</span>
                    <FaArrowRight />
                  </button>

                </div>

              ) : (

                <form className="login-form" onSubmit={handleRegister}>

                  {/* Full Name */}
                  <div className="login-field">
                    <label htmlFor="reg-name">
                      Full name
                    </label>

                    <div className="login-input-wrapper">
                      <FaUser className="login-input-icon" />

                      <input
                        id="reg-name"
                        type="text"
                        placeholder="Your full name"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        required
                      />
                    </div>
                  </div>


                  {/* Email */}
                  <div className="login-field">
                    <label htmlFor="reg-email">
                      Email address
                    </label>

                    <div className="login-input-wrapper">
                      <FaEnvelope className="login-input-icon" />

                      <input
                        id="reg-email"
                        type="email"
                        placeholder="you@example.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>


                  {/* Password */}
                  <div className="login-field">
                    <label htmlFor="reg-password">
                      Password
                    </label>

                    <div className="login-input-wrapper">
                      <FaLock className="login-input-icon" />

                      <input
                        id="reg-password"
                        type={showRegPassword ? "text" : "password"}
                        placeholder="Min. 8 characters"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        required
                      />

                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        aria-label={showRegPassword ? "Hide password" : "Show password"}
                      >
                        {showRegPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>


                  {/* Confirm Password */}
                  <div className="login-field">
                    <label htmlFor="reg-confirm">
                      Confirm password
                    </label>

                    <div className="login-input-wrapper">
                      <FaLock className="login-input-icon" />

                      <input
                        id="reg-confirm"
                        type={showRegConfirm ? "text" : "password"}
                        placeholder="Re-enter your password"
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        required
                      />

                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setShowRegConfirm(!showRegConfirm)}
                        aria-label={showRegConfirm ? "Hide password" : "Show password"}
                      >
                        {showRegConfirm ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>


                  {/* Error */}
                  {regError && (
                    <div className="login-error">
                      {regError}
                    </div>
                  )}


                  {/* Submit */}
                  <button type="submit" className="login-button" disabled={loading}>
                    <span>{loading ? "Creating account..." : "Create account"}</span>
                    <FaArrowRight />
                  </button>

                </form>
              )}
            </>
          )}


          {/* Security / Footer — shared */}

          <div className="login-security">
            <FaShieldAlt />
            <span>Secure access to your machine intelligence platform</span>
          </div>

          <div className="login-copyright">
            © OmniTwin AI. All rights reserved.
          </div>

        </div>

      </section>

    </div>
  );
};

export default Login;