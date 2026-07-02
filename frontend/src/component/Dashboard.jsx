import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Calendar, Clock, User, ClipboardPlus, AlertCircle, 
  XCircle, Power, UserPlus, Sparkles, Activity
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const Dashboard = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("09:00 AM");
  const [bookingReason, setBookingReason] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);

  const timeSlots = [
    "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
    "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM"
  ];

  useEffect(() => {
    const userStr = localStorage.getItem("currentUser");
    if (!userStr) {
      navigate("/");
      return;
    }
    const user = JSON.parse(userStr);
    setCurrentUser(user);
    
    fetchDashboardData(user);
  }, []);

  const fetchDashboardData = async (user) => {
    setLoading(true);
    try {
      if (user.role === "patient") {
        const docRes = await fetch(`${API_URL}/api/users?role=doctor`);
        const docData = await docRes.json();
        setDoctors(docData);
        if (docData.length > 0) {
          setSelectedDoctor(docData[0]._id);
        }

        const apptRes = await fetch(`${API_URL}/api/appointments?patientId=${user._id}`);
        const apptData = await apptRes.json();
        setAppointments(apptData);
      } else if (user.role === "doctor") {
        const apptRes = await fetch(`${API_URL}/api/appointments?doctorId=${user._id}`);
        const apptData = await apptRes.json();
        setAppointments(apptData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    navigate("/");
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!selectedDoctor || !bookingDate || !bookingReason.trim()) {
      alert("Please fill all required fields.");
      return;
    }

    setBookingLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: currentUser._id,
          doctorId: selectedDoctor,
          date: bookingDate,
          timeSlot: bookingTime,
          reason: bookingReason
        })
      });
      const data = await response.json();
      
      if (response.ok) {
        alert("Appointment booked successfully!");
        setBookingReason("");
        const apptRes = await fetch(`${API_URL}/api/appointments?patientId=${currentUser._id}`);
        const apptData = await apptRes.json();
        setAppointments(apptData);
      } else {
        alert(data.error || "Failed to book appointment.");
      }
    } catch (error) {
      console.error("Booking error:", error);
      alert("Error booking appointment.");
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelAppointment = async (apptId) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/appointments/${apptId}/cancel`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" }
      });
      
      if (response.ok) {
        alert("Appointment cancelled successfully!");
        const queryParam = currentUser.role === "patient" 
          ? `patientId=${currentUser._id}` 
          : `doctorId=${currentUser._id}`;
        
        const apptRes = await fetch(`${API_URL}/api/appointments?${queryParam}`);
        const apptData = await apptRes.json();
        setAppointments(apptData);
      } else {
        const data = await response.json();
        alert(data.error || "Failed to cancel appointment.");
      }
    } catch (error) {
      console.error("Cancel error:", error);
      alert("Error canceling appointment.");
    }
  };

  if (loading || !currentUser) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <p style={{ color: "#9ca3af", fontSize: "18px" }}>Loading...</p>
      </div>
    );
  }

  const uniquePatientsMap = {};
  appointments.forEach(appt => {
    if (appt.patient && appt.patient._id) {
      uniquePatientsMap[appt.patient._id] = appt.patient;
    }
  });
  const patientDirectory = Object.values(uniquePatientsMap);

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <ClipboardPlus size={24} style={{ color: "#818cf8" }} />
          <span>Mxpertzinfolabs - HAS</span>
        </div>
        <div className="nav-user">
          <div className="user-badge">
            <User size={14} />
            <span>{currentUser.username}</span>
            <span className={`role-tag ${currentUser.role}`}>
              {currentUser.role}
            </span>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <Power size={14} style={{ marginRight: "6px" }} /> Logout
          </button>
        </div>
      </nav>
 
      <main className="dashboard-main">
        <div style={{ marginBottom: "32px", display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ background: "rgba(129, 140, 248, 0.1)", padding: "12px", borderRadius: "12px" }}>
            <Sparkles size={24} style={{ color: "#818cf8" }} />
          </div>
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: "700", textAlign: "left", marginBottom: "4px" }}>
              Welcome, {currentUser.username}!
            </h2>
            <p style={{ color: "#9ca3af", fontSize: "14px" }}>
              Manage your appointments and directory below.
            </p>
          </div>
        </div>

        <div className="meta-info-grid">
          <div className="meta-item">
            <div className="meta-label">Email</div>
            <div className="meta-value" style={{ fontSize: "14px" }}>{currentUser.email}</div>
          </div>
          {currentUser.phone && (
            <div className="meta-item">
              <div className="meta-label">Phone</div>
              <div className="meta-value">{currentUser.phone}</div>
            </div>
          )}
          {currentUser.role === "doctor" ? (
            <div className="meta-item">
              <div className="meta-label">Specialization</div>
              <div className="meta-value" style={{ color: "#a5b4fc" }}>{currentUser.specialization}</div>
            </div>
          ) : (
            <>
              <div className="meta-item">
                <div className="meta-label">Age</div>
                <div className="meta-value">{currentUser.age} years</div>
              </div>
              <div className="meta-item">
                <div className="meta-label">Gender</div>
                <div className="meta-value">{currentUser.gender}</div>
              </div>
            </>
          )}
        </div>

        {currentUser.role === "patient" && (
          <div className="dashboard-grid patient-grid">
            <div className="glass-card">
              <h3>
                <Calendar size={18} style={{ color: "#818cf8" }} /> Book Appointment
              </h3>
              
              <form onSubmit={handleBookAppointment}>
                <div className="form-group">
                  <label className="form-label">Select Doctor</label>
                  <select
                    className="form-select"
                    value={selectedDoctor}
                    onChange={(e) => setSelectedDoctor(e.target.value)}
                    required
                  >
                    {doctors.length === 0 ? (
                      <option value="">No doctors available</option>
                    ) : (
                      doctors.map((doc) => (
                        <option key={doc._id} value={doc._id}>
                          Dr. {doc.username} ({doc.specialization || "General"})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="form-group-row">
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={bookingDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setBookingDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Time</label>
                    <select
                      className="form-select"
                      value={bookingTime}
                      onChange={(e) => setBookingTime(e.target.value)}
                    >
                      {timeSlots.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Reason / Symptoms</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Write your symptoms here..."
                    value={bookingReason}
                    onChange={(e) => setBookingReason(e.target.value)}
                    required
                  ></textarea>
                </div>

                <button 
                  type="submit" 
                  className="submit-btn" 
                  disabled={bookingLoading || doctors.length === 0}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                >
                  <Activity size={16} /> 
                  {bookingLoading ? "Booking..." : "Book Appointment"}
                </button>
              </form>
            </div>

            <div className="glass-card">
              <h3>
                <Clock size={18} style={{ color: "#34d399" }} /> Booked Appointments
              </h3>
              
              {appointments.length === 0 ? (
                <div className="empty-state">
                  <AlertCircle size={40} className="empty-state-icon" />
                  <p>No appointments found.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Doctor</th>
                        <th>Specialty</th>
                        <th>Date & Time</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((appt) => (
                        <tr key={appt._id}>
                          <td style={{ fontWeight: "600" }}>
                            Dr. {appt.doctor ? appt.doctor.username : "Unknown"}
                          </td>
                          <td style={{ color: "#9ca3af" }}>
                            {appt.doctor ? appt.doctor.specialization : "General"}
                          </td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column" }}>
                              <span style={{ fontWeight: "500" }}>{appt.date}</span>
                              <span style={{ fontSize: "12px", color: "#9ca3af" }}>{appt.timeSlot}</span>
                            </div>
                          </td>
                          <td style={{ maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {appt.reason}
                          </td>
                          <td>
                            <span className={`status-badge ${appt.status}`}>
                              {appt.status}
                            </span>
                          </td>
                          <td>
                            <button
                              className="action-btn-sm"
                              disabled={appt.status === "cancelled"}
                              onClick={() => handleCancelAppointment(appt._id)}
                            >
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

        {currentUser.role === "doctor" && (
          <div className="dashboard-grid">
            <div className="glass-card">
              <h3>
                <Calendar size={18} style={{ color: "#818cf8" }} /> Patient Appointments
              </h3>

              {appointments.length === 0 ? (
                <div className="empty-state">
                  <AlertCircle size={40} className="empty-state-icon" />
                  <p>No appointments found.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Age / Gender</th>
                        <th>Contact</th>
                        <th>Date & Time</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((appt) => (
                        <tr key={appt._id}>
                          <td style={{ fontWeight: "600" }}>
                            {appt.patient ? appt.patient.username : "Unknown"}
                          </td>
                          <td>
                            {appt.patient 
                              ? `${appt.patient.age || "N/A"} yrs, ${appt.patient.gender || "N/A"}`
                              : "N/A"}
                          </td>
                          <td style={{ color: "#9ca3af" }}>
                            {appt.patient && appt.patient.phone ? appt.patient.phone : "N/A"}
                          </td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column" }}>
                              <span style={{ fontWeight: "500" }}>{appt.date}</span>
                              <span style={{ fontSize: "12px", color: "#9ca3af" }}>{appt.timeSlot}</span>
                            </div>
                          </td>
                          <td style={{ maxWidth: "250px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {appt.reason}
                          </td>
                          <td>
                            <span className={`status-badge ${appt.status}`}>
                              {appt.status}
                            </span>
                          </td>
                          <td>
                            <button
                              className="action-btn-sm"
                              disabled={appt.status === "cancelled"}
                              onClick={() => handleCancelAppointment(appt._id)}
                            >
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

            <div className="glass-card" style={{ marginTop: "16px" }}>
              <h3>
                <User size={18} style={{ color: "#34d399" }} /> Patient List
              </h3>

              {patientDirectory.length === 0 ? (
                <div className="empty-state">
                  <UserPlus size={40} className="empty-state-icon" />
                  <p>No patients found.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Age</th>
                        <th>Gender</th>
                        <th>Email</th>
                        <th>Phone</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientDirectory.map((patient) => (
                        <tr key={patient._id}>
                          <td style={{ fontWeight: "600" }}>{patient.username}</td>
                          <td>{patient.age || "N/A"} years</td>
                          <td>{patient.gender || "N/A"}</td>
                          <td style={{ color: "#9ca3af" }}>{patient.email}</td>
                          <td style={{ color: "#9ca3af" }}>{patient.phone || "N/A"}</td>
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
  );
};

export default Dashboard;
