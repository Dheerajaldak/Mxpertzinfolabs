import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardPlus, User, Key, ArrowRight, Mail, Phone,
  Stethoscope, Shield, Calendar, Activity,
  CheckCircle, AlertCircle, X, Sun, Moon, Eye, EyeOff
} from "lucide-react";
import { useTheme } from "../ThemeContext";

const getApiUrl = () => {
  // Vite env variables are replaced at build-time. If VITE_API_URL is set (and isn't localhost), use it.
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
    return envUrl;
  }
  // If we are deployed on a public domain (like Vercel), route to the live Render backend by default.
  if (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
    return "https://mxpertzinfolabs.onrender.com";
  }
  // Default fallback for local development
  return envUrl || "http://localhost:4000";
};

const API_URL = getApiUrl();

/* ── Toast ── */
const Toast = ({ toasts, removeToast }) => (
  <div className="toast-container">
    {toasts.map((t) => (
      <div key={t.id} className={`toast ${t.type}`}>
        {t.type === "success" ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
        <span style={{ flex: 1 }}>{t.message}</span>
        <button onClick={() => removeToast(t.id)}
          style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", display: "flex", padding: 0 }}>
          <X size={13} />
        </button>
      </div>
    ))}
  </div>
);

const Login = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab]     = useState("login");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toasts, setToasts]           = useState([]);
  const [showPassword, setShowPassword] = useState(false);

  const [username, setUsername]           = useState("");
  const [email, setEmail]                 = useState("");
  const [password, setPassword]           = useState("");
  const [role, setRole]                   = useState("patient");
  const [specialization, setSpecialization] = useState("General Physician");
  const [age, setAge]                     = useState("");
  const [gender, setGender]               = useState("Male");
  const [phone, setPhone]                 = useState("");

  const addToast = (msg, type = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message: msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  };
  const removeToast = (id) => setToasts((p) => p.filter((t) => t.id !== id));

  const handleLogin = async (e) => {
    e.preventDefault(); setIsSubmitting(true);
    try {
      const res  = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("currentUser", JSON.stringify(data));
        addToast(`Welcome back, ${data.username}! 🎉`);
        setTimeout(() => navigate("/dashboard"), 600);
      } else addToast(data.error || "Login failed.", "error");
    } catch { addToast("Cannot connect to server.", "error"); }
    finally  { setIsSubmitting(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const payload = { username, email, password, role, phone };
    if (role === "doctor") payload.specialization = specialization;
    else { payload.age = parseInt(age, 10); payload.gender = gender; }
    setIsSubmitting(true);
    try {
      const res  = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        addToast("Registered! Please sign in.");
        setUsername(""); setPassword(""); setEmail(""); setAge(""); setPhone("");
        setActiveTab("login");
      } else addToast(data.error || "Registration failed.", "error");
    } catch { addToast("Cannot connect to server.", "error"); }
    finally  { setIsSubmitting(false); }
  };

  const FEATURES = [
    { icon: <User size={15} />,        color: "var(--primary-light)", bg: "rgba(14,165,233,.14)", label: "Patient & Doctor Portals" },
    { icon: <Calendar size={15} />,    color: "var(--teal)",          bg: "rgba(20,184,166,.14)", label: "Easy Appointment Booking" },
    { icon: <Activity size={15} />,    color: "var(--violet)",        bg: "rgba(139,92,246,.14)", label: "Real-time Status Tracking" },
    { icon: <Shield size={15} />,      color: "var(--emerald)",       bg: "rgba(16,185,129,.14)", label: "Secure Authentication" },
  ];

  return (
    <>
      <Toast toasts={toasts} removeToast={removeToast} />

      <div className="login-page">
        {/* Background */}
        <div className="login-bg" />
        <div className="login-orb-1" />
        <div className="login-orb-2" />

        {/* Theme toggle — fixed top-right */}
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{ position: "fixed", top: 18, right: 18, zIndex: 10 }}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="login-inner">
          <div className="login-layout">

            {/* ── Hero Panel ── */}
            <div className="login-hero">
              <div className="login-hero-brand">
              <div className="login-hero-icon">
                <ClipboardPlus size={24} color="white" />
              </div>
              <div>
                <div className="login-hero-name" style={{ fontFamily: "var(--font-heading)", fontWeight: 800 }}>
                  M<span style={{ color: "var(--primary)" }}>xpertz</span>infolab
                </div>
                <div className="login-hero-sub">Hospital Appointment System</div>
              </div>
            </div>

              <h1 className="login-hero-title">
                Smart Healthcare<br />
                <span>Appointment</span><br />
                Management
              </h1>
              <p className="login-hero-desc">
                Connect patients and doctors seamlessly — book appointments,
                manage schedules, and deliver better care all in one place.
              </p>

              <div className="login-features">
                {FEATURES.map((f, i) => (
                  <div className="login-feature" key={i}>
                    <div className="login-feature-icon" style={{ background: f.bg, color: f.color }}>
                      {f.icon}
                    </div>
                    <span>{f.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Auth Card ── */}
            <div className="auth-card">
              {/* Mobile brand */}
              <div className="auth-mobile-brand">
                <div className="auth-mobile-icon"><ClipboardPlus size={18} color="white" /></div>
                <div>
                  <div className="auth-mobile-name" style={{ fontFamily: "var(--font-heading)", fontWeight: 800 }}>
                    M<span style={{ color: "var(--primary)" }}>xpertz</span>infolab
                  </div>
                  <div className="auth-mobile-sub">Hospital Appointment System</div>
                </div>
                {/* Theme toggle on mobile inside card */}
                <button
                  className="theme-toggle"
                  onClick={toggleTheme}
                  style={{ marginLeft: "auto", position: "static" }}
                  title="Toggle theme"
                >
                  {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                </button>
              </div>

              <div className="auth-form-title">
                {activeTab === "login" ? "Welcome back 👋" : "Create account"}
              </div>
              <div className="auth-form-sub">
                {activeTab === "login"
                  ? "Sign in to your hospital portal"
                  : "Register as patient or doctor"}
              </div>

              {/* Tabs */}
              <div className="auth-tabs">
                {["login","register"].map((tab) => (
                  <button
                    key={tab}
                    className={`auth-tab-btn ${activeTab === tab ? "active" : ""}`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab === "login" ? "Sign In" : "Register"}
                  </button>
                ))}
              </div>

              {/* ── Login ── */}
              {activeTab === "login" && (
                <form onSubmit={handleLogin}>
                  <div className="fg">
                    <label className="fl">Username</label>
                    <div className="fi-icon">
                      <User size={15} />
                      <input id="login-username" type="text" className="fi"
                        placeholder="Enter your username"
                        value={username} onChange={(e) => setUsername(e.target.value)}
                        required autoComplete="username" />
                    </div>
                  </div>
                  <div className="fg">
                    <label className="fl">Password</label>
                    <div style={{ position: "relative" }}>
                      <div className="fi-icon">
                        <Key size={15} />
                        <input id="login-password" type={showPassword ? "text" : "password"} className="fi"
                          placeholder="Enter your password"
                          value={password} onChange={(e) => setPassword(e.target.value)}
                          required autoComplete="current-password"
                          style={{ paddingRight: "40px" }} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          color: "var(--text-3)",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          height: "100%",
                          zIndex: 5
                        }}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <button id="login-submit" type="submit" className="submit-btn" disabled={isSubmitting}>
                    {isSubmitting ? <><div className="btn-spin" />Signing In...</> : <>Sign In <ArrowRight size={15} /></>}
                  </button>
                </form>
              )}

              {/* ── Register ── */}
              {activeTab === "register" && (
                <form onSubmit={handleRegister}>
                  {/* Role toggle */}
                  <div className="role-toggle">
                    {["patient","doctor"].map((r) => (
                      <button key={r} type="button"
                        className={`role-btn ${role === r ? "active" : ""}`}
                        onClick={() => setRole(r)}>
                        {r === "patient" ? <User size={13} /> : <Stethoscope size={13} />}
                        {r.charAt(0).toUpperCase() + r.slice(1)}
                      </button>
                    ))}
                  </div>

                  <div className="fg-row" style={{ marginBottom: 0 }}>
                    <div className="fg">
                      <label className="fl">Username</label>
                      <input id="reg-username" type="text" className="fi"
                        placeholder="Username"
                        value={username} onChange={(e) => setUsername(e.target.value)} required />
                    </div>
                    <div className="fg">
                      <label className="fl">Email</label>
                      <input id="reg-email" type="email" className="fi"
                        placeholder="Email"
                        value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                  </div>

                  <div className="fg-row" style={{ marginBottom: 0 }}>
                    <div className="fg">
                      <label className="fl">Password</label>
                      <div style={{ position: "relative" }}>
                        <div className="fi-icon">
                          <Key size={15} />
                          <input id="reg-password" type={showPassword ? "text" : "password"} className="fi"
                            placeholder="Password"
                            value={password} onChange={(e) => setPassword(e.target.value)} required
                            style={{ paddingRight: "40px" }} />
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          style={{
                            position: "absolute",
                            right: "12px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            background: "none",
                            border: "none",
                            color: "var(--text-3)",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            height: "100%",
                            zIndex: 5
                          }}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    <div className="fg">
                      <label className="fl">Phone</label>
                      <input id="reg-phone" type="tel" className="fi"
                        placeholder="Phone (optional)"
                        value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                  </div>

                  {role === "doctor" ? (
                    <div className="fg">
                      <label className="fl">Specialization</label>
                      <select id="reg-spec" className="fs" value={specialization}
                        onChange={(e) => setSpecialization(e.target.value)}>
                        {["General Physician","Cardiologist","Pediatrician","Dermatologist",
                          "Neurologist","Orthopedic","Psychiatrist","ENT Specialist"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="fg-row" style={{ marginBottom: 0 }}>
                      <div className="fg">
                        <label className="fl">Age</label>
                        <input id="reg-age" type="number" className="fi"
                          placeholder="Age" value={age}
                          onChange={(e) => setAge(e.target.value)} min="1" max="120" required />
                      </div>
                      <div className="fg">
                        <label className="fl">Gender</label>
                        <select id="reg-gender" className="fs" value={gender}
                          onChange={(e) => setGender(e.target.value)}>
                          <option>Male</option>
                          <option>Female</option>
                          <option>Other</option>
                        </select>
                      </div>
                    </div>
                  )}

                  <button id="register-submit" type="submit" className="submit-btn"
                    disabled={isSubmitting} style={{ marginTop: 8 }}>
                    {isSubmitting
                      ? <><div className="btn-spin" />Creating Account...</>
                      : <>Create Account <ArrowRight size={15} /></>}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;
