import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, Clock, User, ClipboardPlus, AlertCircle, XCircle,
  Power, UserPlus, Sparkles, Activity, Stethoscope,
  CheckCircle, X, RefreshCw, Users, CalendarCheck, Ban, Sun, Moon,
} from "lucide-react";
import { useTheme } from "../ThemeContext";

const getApiUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
    return envUrl;
  }
  if (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
    return "https://mxpertzinfolabs.onrender.com";
  }
  return envUrl || "http://localhost:4000";
};

const API_URL = getApiUrl();
const init = (name = "") => (name[0] || "?").toUpperCase();

/* ── Toast ── */
const Toast = ({ toasts, removeToast }) => (
  <div className="toast-container">
    {toasts.map((t) => (
      <div key={t.id} className={`toast ${t.type}`}>
        {t.type === "success" ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
        <span style={{ flex: 1 }}>{t.message}</span>
        <button onClick={() => removeToast(t.id)}
          style={{ background:"none",border:"none",cursor:"pointer",color:"inherit",display:"flex",padding:0 }}>
          <X size={13} />
        </button>
      </div>
    ))}
  </div>
);

/* ── Confirm Modal ── */
const ConfirmModal = ({ open, onClose, onConfirm }) => {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-icon-wrap"><XCircle size={24} /></div>
        <div className="modal-title">Cancel Appointment</div>
        <div className="modal-desc">Are you sure you want to cancel this appointment? This action cannot be undone.</div>
        <div className="modal-actions">
          <button className="modal-btn-cancel" onClick={onClose}>Keep It</button>
          <button className="modal-btn-confirm" onClick={onConfirm}>Yes, Cancel</button>
        </div>
      </div>
    </div>
  );
};

/* ── Stat Card ── */
const StatCard = ({ icon, value, label, color }) => (
  <div className={`stat-card ${color}`}>
    <div className={`stat-ico ${color}`}>{icon}</div>
    <div className="stat-info">
      <div className="stat-num">{value}</div>
      <div className="stat-lbl">{label}</div>
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors]         = useState([]);
  const [toasts, setToasts]           = useState([]);
  const [modal, setModal]             = useState({ open: false, id: null });

  const [selDoc, setSelDoc]   = useState("");
  const [date, setDate]       = useState("");
  const [time, setTime]       = useState("09:00 AM");
  const [reason, setReason]   = useState("");
  const [booking, setBooking] = useState(false);

  const TIME_SLOTS = [
    "09:00 AM","09:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM",
    "02:00 PM","02:30 PM","03:00 PM","03:30 PM","04:00 PM","04:30 PM",
  ];

  const addToast = (msg, type = "success") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message: msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4200);
  };
  const removeToast = (id) => setToasts((p) => p.filter((t) => t.id !== id));

  useEffect(() => {
    const raw = localStorage.getItem("currentUser");
    if (!raw) { navigate("/"); return; }
    const u = JSON.parse(raw);
    setCurrentUser(u);
    load(u);
  }, []);

  const load = async (u, silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    try {
      if (u.role === "patient") {
        const [dR, aR] = await Promise.all([
          fetch(`${API_URL}/api/users?role=doctor`),
          fetch(`${API_URL}/api/appointments?patientId=${u._id}`),
        ]);
        const docs = await dR.json();
        const appts = await aR.json();
        setDoctors(docs);
        if (docs.length && !selDoc) setSelDoc(docs[0]._id);
        setAppointments(appts);
      } else {
        const aR = await fetch(`${API_URL}/api/appointments?doctorId=${u._id}`);
        setAppointments(await aR.json());
      }
    } catch { addToast("Failed to load data.", "error"); }
    finally { setLoading(false); setRefreshing(false); }
  };

  const handleLogout = () => { localStorage.removeItem("currentUser"); navigate("/"); };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selDoc || !date || !reason.trim()) { addToast("Fill all required fields.", "error"); return; }
    setBooking(true);
    try {
      const res = await fetch(`${API_URL}/api/appointments`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ patientId:currentUser._id, doctorId:selDoc, date, timeSlot:time, reason }),
      });
      const data = await res.json();
      if (res.ok) {
        addToast("Appointment booked! 🎉"); setReason(""); setDate("");
        await load(currentUser, true);
      } else addToast(data.error || "Booking failed.", "error");
    } catch { addToast("Error booking appointment.", "error"); }
    finally { setBooking(false); }
  };

  const handleCancel = async () => {
    const id = modal.id; setModal({ open:false, id:null });
    try {
      const res = await fetch(`${API_URL}/api/appointments/${id}/cancel`, {
        method:"PUT", headers:{"Content-Type":"application/json"},
      });
      if (res.ok) { addToast("Appointment cancelled."); await load(currentUser, true); }
      else { const d = await res.json(); addToast(d.error || "Cancel failed.", "error"); }
    } catch { addToast("Error cancelling.", "error"); }
  };

  if (loading || !currentUser) return (
    <div className="loading-screen">
      <div className="loading-spinner" />
      <div className="loading-txt">Loading your dashboard...</div>
    </div>
  );

  const booked    = appointments.filter((a) => a.status === "booked").length;
  const cancelled = appointments.filter((a) => a.status === "cancelled").length;
  const today     = new Date().toISOString().split("T")[0];

  const patientsMap = {};
  appointments.forEach((a) => { if (a.patient?._id) patientsMap[a.patient._id] = a.patient; });
  const patients = Object.values(patientsMap);

  return (
    <>
      <Toast toasts={toasts} removeToast={removeToast} />
      <ConfirmModal open={modal.open} onClose={() => setModal({open:false,id:null})} onConfirm={handleCancel} />

      <div className="dash-wrap">
        {/* ── Navbar ── */}
        <nav className="dash-nav">
          <div className="dash-brand">
            <div className="dash-brand-icon"><ClipboardPlus size={22} color="white" /></div>
            <div>
              <div className="dash-brand-name" style={{ fontFamily: "var(--font-heading)", fontWeight: 800 }}>
                M<span style={{ color: "var(--primary)" }}>xpertz</span>infolabs
              </div>
              <div className="dash-brand-sub">Hospital Appointment System</div>
            </div>
          </div>

          <div className="dash-nav-right">
            {/* Theme toggle */}
            <button className="theme-toggle" onClick={toggleTheme}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}>
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="user-chip">
              <div className="user-ava">{init(currentUser.username)}</div>
              <span className="user-name">{currentUser.username}</span>
              <span className={`role-tag ${currentUser.role}`}>{currentUser.role}</span>
            </div>

            <button className="logout-btn" onClick={handleLogout} id="logout-btn">
              <Power size={14} /> Logout
            </button>
          </div>
        </nav>

        {/* ── Main ── */}
        <main className="dash-main">

          {/* Welcome */}
          <div className="welcome-row">
            <div className="welcome-left">
              <div className="welcome-icon">
                <Sparkles size={22} color="var(--primary-light)" />
              </div>
              <div>
                <div className="welcome-title">
                  Welcome, <span>{currentUser.username}</span>!
                </div>
                <div className="welcome-sub">
                  {currentUser.role === "doctor"
                    ? `Dr. ${currentUser.username} · ${currentUser.specialization || "General Physician"}`
                    : "Manage your health appointments below"}
                </div>
              </div>
            </div>
            <button
              className="refresh-btn" id="refresh-btn"
              onClick={() => load(currentUser, true)}
            >
              <RefreshCw size={14}
                style={{ animation: refreshing ? "spin .8s linear infinite" : "none" }} />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          {/* Meta row */}
          <div className="meta-row">
            <div className="meta-card">
              <div className="meta-lbl">Email</div>
              <div className="meta-val" style={{ fontSize:12.5 }}>{currentUser.email}</div>
            </div>
            {currentUser.phone && (
              <div className="meta-card">
                <div className="meta-lbl">Phone</div>
                <div className="meta-val">{currentUser.phone}</div>
              </div>
            )}
            {currentUser.role === "doctor" ? (
              <div className="meta-card">
                <div className="meta-lbl">Specialization</div>
                <div className="meta-val" style={{ color:"var(--violet)" }}>{currentUser.specialization}</div>
              </div>
            ) : (
              <>
                <div className="meta-card">
                  <div className="meta-lbl">Age</div>
                  <div className="meta-val">{currentUser.age} yrs</div>
                </div>
                <div className="meta-card">
                  <div className="meta-lbl">Gender</div>
                  <div className="meta-val">{currentUser.gender}</div>
                </div>
              </>
            )}
            <div className="meta-card">
              <div className="meta-lbl">Role</div>
              <div className="meta-val" style={{ color: currentUser.role === "doctor" ? "var(--violet)" : "var(--teal)", textTransform:"capitalize" }}>
                {currentUser.role}
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="stats-grid">
            <StatCard icon={<CalendarCheck size={20}/>} value={appointments.length} label="Total Appointments" color="blue" />
            <StatCard icon={<Activity size={20}/>}       value={booked}             label="Active Bookings"    color="teal" />
            <StatCard icon={<Ban size={20}/>}            value={cancelled}          label="Cancelled"          color="red" />
            {currentUser.role === "patient"
              ? <StatCard icon={<Stethoscope size={20}/>} value={doctors.length}    label="Doctors Available"  color="violet" />
              : <StatCard icon={<Users size={20}/>}       value={patients.length}   label="Unique Patients"    color="emerald" />}
          </div>

          {/* ── Patient View ── */}
          {currentUser.role === "patient" && (
            <div className={`dash-grid patient-split`}>

              {/* Book */}
              <div className="card">
                <div className="card-head">
                  <div className="card-title">
                    <Calendar size={17} color="var(--primary-light)" /> Book Appointment
                  </div>
                </div>
                <form onSubmit={handleBook}>
                  <div className="fg">
                    <label className="fl">Select Doctor</label>
                    <select id="sel-doctor" className="fs" value={selDoc}
                      onChange={(e) => setSelDoc(e.target.value)} required>
                      {doctors.length === 0
                        ? <option value="">No doctors available</option>
                        : doctors.map((d) => (
                          <option key={d._id} value={d._id}>
                            Dr. {d.username} – {d.specialization || "General"}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="fg-row">
                    <div className="fg">
                      <label className="fl">Date</label>
                      <input id="book-date" type="date" className="fi"
                        value={date} min={today}
                        onChange={(e) => setDate(e.target.value)} required />
                    </div>
                    <div className="fg">
                      <label className="fl">Time Slot</label>
                      <select id="book-time" className="fs" value={time}
                        onChange={(e) => setTime(e.target.value)}>
                        {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="fg">
                    <label className="fl">Reason / Symptoms</label>
                    <textarea id="book-reason" className="ft"
                      placeholder="Describe your symptoms…"
                      value={reason} onChange={(e) => setReason(e.target.value)} required />
                  </div>

                  <button id="book-btn" type="submit" className="submit-btn"
                    disabled={booking || !doctors.length}>
                    {booking
                      ? <><div className="btn-spin" />Booking…</>
                      : <><CalendarCheck size={15} />Book Appointment</>}
                  </button>
                </form>
              </div>

              {/* My Appointments */}
              <div className="card">
                <div className="card-head">
                  <div className="card-title">
                    <Clock size={17} color="var(--teal)" /> My Appointments
                  </div>
                  {appointments.length > 0 && <div className="card-badge">{appointments.length} total</div>}
                </div>

                {appointments.length === 0 ? (
                  <div className="empty">
                    <AlertCircle size={40} />
                    <p>No appointments yet</p>
                    <small>Book your first appointment using the form</small>
                  </div>
                ) : (
                  <div className="tbl-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Doctor</th>
                          <th>Specialty</th>
                          <th>Date & Time</th>
                          <th>Reason</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {appointments.map((a) => (
                          <tr key={a._id}>
                            <td>
                              <div className="cell-name">
                                <div className="ava-doc">{init(a.doctor?.username)}</div>
                                <span style={{ fontWeight:600 }}>Dr. {a.doctor?.username || "Unknown"}</span>
                              </div>
                            </td>
                            <td style={{ color:"var(--text-3)", fontSize:13 }}>{a.doctor?.specialization || "General"}</td>
                            <td>
                              <div className="dt-stack">
                                <span className="dt-d">{a.date}</span>
                                <span className="dt-t">{a.timeSlot}</span>
                              </div>
                            </td>
                            <td><span className="trunc" style={{ maxWidth:140, display:"block" }} title={a.reason}>{a.reason}</span></td>
                            <td><span className={`badge ${a.status}`}>{a.status}</span></td>
                            <td>
                              <button className="act-btn" disabled={a.status === "cancelled"}
                                onClick={() => setModal({open:true,id:a._id})}>
                                <XCircle size={12} /> Cancel
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Doctor View ── */}
          {currentUser.role === "doctor" && (
            <div className="dash-grid">
              {/* Patient Appointments */}
              <div className="card">
                <div className="card-head">
                  <div className="card-title">
                    <Calendar size={17} color="var(--primary-light)" /> Patient Appointments
                  </div>
                  {appointments.length > 0 && <div className="card-badge">{appointments.length} total</div>}
                </div>

                {appointments.length === 0 ? (
                  <div className="empty">
                    <AlertCircle size={40} />
                    <p>No appointments yet</p>
                    <small>Patient bookings will appear here</small>
                  </div>
                ) : (
                  <div className="tbl-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Patient</th>
                          <th>Age / Gender</th>
                          <th>Contact</th>
                          <th>Date & Time</th>
                          <th>Reason</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {appointments.map((a) => (
                          <tr key={a._id}>
                            <td>
                              <div className="cell-name">
                                <div className="ava-pat">{init(a.patient?.username)}</div>
                                <span style={{ fontWeight:600 }}>{a.patient?.username || "Unknown"}</span>
                              </div>
                            </td>
                            <td style={{ fontSize:13 }}>
                              {a.patient ? `${a.patient.age || "N/A"} yrs, ${a.patient.gender || "N/A"}` : "N/A"}
                            </td>
                            <td style={{ color:"var(--text-3)", fontSize:13 }}>{a.patient?.phone || "N/A"}</td>
                            <td>
                              <div className="dt-stack">
                                <span className="dt-d">{a.date}</span>
                                <span className="dt-t">{a.timeSlot}</span>
                              </div>
                            </td>
                            <td><span className="trunc" style={{ maxWidth:170, display:"block" }} title={a.reason}>{a.reason}</span></td>
                            <td><span className={`badge ${a.status}`}>{a.status}</span></td>
                            <td>
                              <button className="act-btn" disabled={a.status === "cancelled"}
                                onClick={() => setModal({open:true,id:a._id})}>
                                <XCircle size={12} /> Cancel
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Patient Directory */}
              <div className="card" style={{ marginTop:22 }}>
                <div className="card-head">
                  <div className="card-title">
                    <Users size={17} color="var(--teal)" /> Patient Directory
                  </div>
                  {patients.length > 0 && <div className="card-badge">{patients.length} patients</div>}
                </div>

                {patients.length === 0 ? (
                  <div className="empty">
                    <UserPlus size={40} />
                    <p>No patients yet</p>
                    <small>Patients will appear here after booking</small>
                  </div>
                ) : (
                  <div className="tbl-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Patient Name</th>
                          <th>Age</th>
                          <th>Gender</th>
                          <th>Email</th>
                          <th>Phone</th>
                        </tr>
                      </thead>
                      <tbody>
                        {patients.map((p) => (
                          <tr key={p._id}>
                            <td>
                              <div className="cell-name">
                                <div className="ava-pat">{init(p.username)}</div>
                                <span style={{ fontWeight:600 }}>{p.username}</span>
                              </div>
                            </td>
                            <td>{p.age ? `${p.age} yrs` : "N/A"}</td>
                            <td>{p.gender || "N/A"}</td>
                            <td style={{ color:"var(--text-3)", fontSize:13 }}>{p.email}</td>
                            <td style={{ color:"var(--text-3)", fontSize:13 }}>{p.phone || "N/A"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default Dashboard;
