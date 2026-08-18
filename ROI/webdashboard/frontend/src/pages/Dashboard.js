import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

const Dashboard = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liveStatus, setLiveStatus] = useState("clear");
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    const eventSource = new EventSource("http://localhost:5001/events");
    eventSource.onmessage = (e) => {
      setLiveStatus(e.data);
      if (e.data === "intrusion") {
        const audio = new Audio("/alert.mp3");
        audio.play().catch((err) => console.error("Audio play failed:", err));
      }
    };
    return () => eventSource.close();
  }, []);

  const fetchSnapshots = async (date = "") => {
    setLoading(true);
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch(`http://localhost:5001/snapshots${date ? `?date=${date}` : ""}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to fetch snapshots");
      const data = await res.json();
      setSnapshots(data);
    } catch (err) {
      console.error("Error fetching snapshots:", err);
      setError("Unable to load snapshots.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) fetchSnapshots();
  }, [currentUser]);

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to logout?")) {
      await logout();
      navigate("/login");
    }
  };

  const handleDateChange = (e) => {
    const date = e.target.value;
    setSelectedDate(date);
    fetchSnapshots(date);
  };

  return (
  <div className={`dashboard-container ${liveStatus === "intrusion" ? "alert-active" : ""}`}>
    
    {/* 🔹 HEADER */}
    <header className="header">
      <h2>🛡 Smart Intrusion System</h2>
      <div className="header-right">
        <span className="user">{currentUser?.email}</span>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </div>
    </header>

    {/* 🔹 STATUS BAR */}
    <div className={`status-bar ${liveStatus === "intrusion" ? "alert" : "safe"}`}>
      {liveStatus === "intrusion"
        ? "🚨 Intrusion Detected"
        : "✅ Area Secure"}
    </div>

    {/* 🔹 MAIN GRID */}
    {/* 🔹 STATS BAR */}
<div className="stats-bar">
  <div className="stat-card">
    <h4>Total Snapshots</h4>
    <p>{snapshots.length}</p>
  </div>

  <div className="stat-card">
    <h4>Status</h4>
    <p>{liveStatus === "intrusion" ? "ALERT" : "SAFE"}</p>
  </div>

  <div className="stat-card">
    <h4>Last Activity</h4>
    <p>{snapshots[0]?.timestamp || "No Data"}</p>
  </div>
</div>
    <div className="main-grid">

      {/* LEFT → LIVE FEED */}
      <div className="card live-feed">
        <h3>🎥 Live Feed</h3>
        <img
          src="http://localhost:5001/video_feed"
          alt="Live Feed"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "/no-feed.png";
          }}
        />
      </div>

      {/* RIGHT → SNAPSHOTS */}
      <div className="card snapshots">
        <div className="snap-header">
          <h3>🖼️ Snapshots</h3>
          <input type="date" value={selectedDate} onChange={handleDateChange} />
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p className="error">{error}</p>
        ) : snapshots.length === 0 ? (
          <p>No snapshots yet</p>
        ) : (
          <div className="snapshot-grid">
            {snapshots.map((snap, index) => (
              <div key={index} className="snap-card">
                <img
                  src={`http://localhost:5001${snap.url}`}
                  alt="snapshot"
                />
                <p>{snap.timestamp}</p>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  </div>
);
};

export default Dashboard;
