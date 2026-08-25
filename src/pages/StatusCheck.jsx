import { useState } from "react";
import { db } from "../firebase";
import { doc, getDoc } from "firebase/firestore";

export default function StatusCheck() {
  const [id, setId] = useState("");
  const [complaint, setComplaint] = useState(null);
  const [notFound, setNotFound] = useState(false);

  async function handleCheck() {
    setNotFound(false);
    setComplaint(null);
    const ref = doc(db, "complaints", id.trim());
    const snap = await getDoc(ref);
    if (snap.exists()) {
      setComplaint(snap.data());
    } else {
      setNotFound(true);
    }
  }

  return (
    <div className="card">
      <h2>Check Complaint Status</h2>
      <input
        value={id}
        onChange={(e) => setId(e.target.value)}
        placeholder="Enter Complaint ID"
      />
      <button onClick={handleCheck}>Check Status</button>

      {notFound && <p className="error">No complaint found with this ID.</p>}

      {complaint && (
        <div className="result-box">
          <p><b>Category:</b> {complaint.category}</p>
          <p><b>Department:</b> {complaint.department}</p>
          <p><b>Status:</b> {complaint.status}</p>
          {complaint.escalated && (
            <p className="badge-danger">⚠ SLA Breached — Escalated</p>
          )}
        </div>
      )}
    </div>
  );
}