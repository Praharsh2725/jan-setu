import { useState } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";

import ComplaintForm from "./pages/ComplaintForm.jsx";
import StatusCheck from "./pages/StatusCheck.jsx";
import AdminPanel from "./pages/AdminPanel.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import CommunityFeed from "./pages/CommunityFeed.jsx";
import MyComplaints from "./pages/MyComplaints.jsx";

function AdminGate() {
  const [authed, setAuthed] = useState(
    sessionStorage.getItem("isAdmin") === "true"
  );

  if (!authed) {
    return <AdminLogin onSuccess={() => setAuthed(true)} />;
  }

  return <AdminPanel />;
}

export default function App() {
  return (
    <BrowserRouter>
      <img src="/logo.png" className="watermark" alt="" />

      <nav className="navbar">
        <div className="navbar-brand">
          <img src="/logo.png" className="navbar-logo" alt="Jan Setu Logo" />
          <h1>Jan Setu</h1>
        </div>
        <div className="nav-links">
          <NavLink to="/" end>📝 Report Issue</NavLink>
          <NavLink to="/status">🔍 Check Status</NavLink>
          <NavLink to="/feed">🌐 Community Feed</NavLink>
          <NavLink to="/my-complaints">📋 My Complaints</NavLink>
          <NavLink to="/admin">🛠️ Admin</NavLink>
        </div>
      </nav>

      {/* Sliding Welcome Panel (Ticker) */}
      <div className="welcome-ticker-container">
        <div className="welcome-ticker-text">
          <span>📢 Welcome to the Jan Setu Portal — Empowering citizens for a cleaner and smarter community! 🇮🇳</span>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<ComplaintForm />} />
        <Route path="/status" element={<StatusCheck />} />
        <Route path="/feed" element={<CommunityFeed />} />
        <Route path="/my-complaints" element={<MyComplaints />} />
        <Route path="/admin" element={<AdminGate />} />
      </Routes>
    </BrowserRouter>
  );
}