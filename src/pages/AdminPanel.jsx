import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, getDocs, updateDoc, doc, query, orderBy } from "firebase/firestore";

export default function AdminPanel() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolutionImages, setResolutionImages] = useState({});

  useEffect(() => {
    fetchAdminData();
  }, []);

  async function fetchAdminData() {
    setLoading(true);
    try {
      const q = query(collection(db, "complaints"), orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      const now = new Date();

      const list = snapshot.docs.map((d) => {
        const data = d.data();
        let isEscalated = data.escalated || false;

        // Auto-Escalation Logic: If deadline passed & still Pending
        if (data.status === "Pending" && data.slaDeadline) {
          const deadlineDate = data.slaDeadline.toDate ? data.slaDeadline.toDate() : new Date(data.slaDeadline);
          if (now > deadlineDate) {
            isEscalated = true;
          }
        }

        return {
          id: d.id,
          ...data,
          status: isEscalated && data.status === "Pending" ? "Escalated" : data.status,
          isOverdue: isEscalated
        };
      });

      setComplaints(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleImageUpload(id, file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Image size should be under 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setResolutionImages((prev) => ({ ...prev, [id]: reader.result }));
    };
    reader.readAsDataURL(file);
  }

  async function handleStatusChange(id, newStatus) {
    try {
      const docRef = doc(db, "complaints", id);
      const updateData = { 
        status: newStatus,
        escalated: newStatus === "Escalated"
      };

      if (newStatus === "Resolved" && resolutionImages[id]) {
        updateData.resolutionImage = resolutionImages[id];
        updateData.resolvedAt = new Date().toISOString();
        updateData.escalated = false;
      }

      await updateDoc(docRef, updateData);
      
      setComplaints((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: newStatus, resolutionImage: updateData.resolutionImage || item.resolutionImage, isOverdue: false }
            : item
        )
      );
      alert(`Status updated to ${newStatus}`);
    } catch (err) {
      alert("Failed to update status.");
    }
  }

  if (loading) return <div className="loading-text">Loading Admin Dashboard...</div>;

  return (
    <div style={{ padding: "30px", maxWidth: "1200px", margin: "0 auto" }}>
      <h2>🛠️ Admin Control Portal</h2>
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Category</th>
            <th>Issue Photo</th>
            <th>Location</th>
            <th>Upvotes</th>
            <th>Status</th>
            <th>Resolution Proof (Upload)</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((item) => (
            <tr 
              key={item.id} 
              style={{ background: item.status === "Escalated" ? "#fef2f2" : "white" }}
            >
              <td style={{ fontSize: "11px", fontWeight: "bold" }}>{item.id}</td>
              <td>{item.category}</td>
              <td>
                {item.imageUrl ? (
                  <a href={item.imageUrl} target="_blank" rel="noreferrer">
                    <img src={item.imageUrl} alt="Proof" style={{ width: "45px", height: "45px", objectFit: "cover", borderRadius: "6px" }} />
                  </a>
                ) : (
                  <span style={{ color: "#94a3b8" }}>No Image</span>
                )}
              </td>
              <td style={{ fontSize: "12px" }}>{item.manualAddress || "N/A"}</td>
              <td style={{ fontWeight: "bold", color: "#16a34a" }}>👍 {item.upvotes || 1}</td>
              <td>
                <span 
                  className={`badge badge-${item.status.toLowerCase().replace(" ", "-")}`}
                  style={{
                    background: item.status === "Escalated" ? "#dc2626" : undefined,
                    color: item.status === "Escalated" ? "white" : undefined
                  }}
                >
                  {item.status === "Escalated" ? "🚨 ESCALATED" : item.status}
                </span>
              </td>
              <td>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(item.id, e.target.files[0])}
                  style={{ fontSize: "11px", width: "160px" }}
                />
                {resolutionImages[item.id] && (
                  <span style={{ fontSize: "10px", color: "#16a34a", display: "block" }}>✓ Photo Ready</span>
                )}
              </td>
              <td>
                <select
                  value={item.status}
                  onChange={(e) => handleStatusChange(item.id, e.target.value)}
                  style={{ width: "auto", padding: "4px 8px", fontSize: "12px" }}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Escalated">🚨 Escalated</option>
                  <option value="Re-Opened">Re-Opened</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}