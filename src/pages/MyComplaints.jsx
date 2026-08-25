import { useState, useEffect } from "react";
import { db } from "../firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";

export default function MyComplaints() {
  const [myList, setMyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ratings, setRatings] = useState({});
  const [feedbacks, setFeedbacks] = useState({});

  useEffect(() => {
    fetchMyComplaints();
  }, []);

  async function fetchMyComplaints() {
    const savedIds = JSON.parse(localStorage.getItem("myComplaints") || "[]");
    const fetched = [];

    for (const id of savedIds) {
      try {
        const docRef = doc(db, "complaints", id);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          fetched.push({ id: snap.id, ...snap.data() });
        }
      } catch (err) {
        console.error("Error fetching complaint:", err);
      }
    }
    setMyList(fetched);
    setLoading(false);
  }

  async function handleRatingSubmit(id) {
    const star = ratings[id];
    const text = feedbacks[id] || "";

    if (!star) {
      alert("Please select a star rating first.");
      return;
    }

    try {
      const docRef = doc(db, "complaints", id);
      await updateDoc(docRef, {
        userRating: star,
        userFeedback: text
      });

      setMyList((prev) =>
        prev.map((item) => (item.id === id ? { ...item, userRating: star, userFeedback: text } : item))
      );
      alert("Thank you for your rating & feedback!");
    } catch (err) {
      alert("Failed to submit feedback.");
    }
  }

  async function handleReopenIssue(id) {
    try {
      const docRef = doc(db, "complaints", id);
      await updateDoc(docRef, {
        status: "Re-Opened",
        reopenedAt: new Date().toISOString()
      });

      setMyList((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: "Re-Opened" } : item))
      );
      alert("Issue has been Re-Opened! Admin has been notified.");
    } catch (err) {
      alert("Failed to re-open issue.");
    }
  }

  if (loading) return <div className="loading-text">Fetching your complaints...</div>;

  return (
    <div className="feed-container" style={{ maxWidth: "800px", margin: "0 auto", padding: "20px" }}>
      <h2>📋 My Tracked Complaints</h2>
      {myList.length === 0 ? (
        <p>You haven't submitted any complaints from this browser yet.</p>
      ) : (
        <div className="feed-list" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {myList.map((item) => (
            <div className="feed-card" key={item.id} style={{ background: "white", padding: "18px", borderRadius: "14px", border: "1px solid #e2e8f0" }}>
              <div className="feed-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="feed-category" style={{ fontWeight: "bold", color: "#ea580c" }}>{item.category}</span>
                <span className={`badge badge-${item.status.toLowerCase().replace(" ", "-")}`}>{item.status}</span>
              </div>
              
              <p className="feed-description" style={{ margin: "10px 0" }}>{item.description}</p>

              {item.imageUrl && (
                <div style={{ marginBottom: "10px" }}>
                  <img src={item.imageUrl} alt="Issue" style={{ width: "100%", maxHeight: "200px", objectFit: "cover", borderRadius: "8px" }} />
                </div>
              )}

              <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "12px" }}>
                🆔 ID: <strong>{item.id}</strong> | 🏢 Dept: <strong>{item.department}</strong>
              </div>

              {/* RESOLUTION PROOF & FEEDBACK SECTION */}
              {item.status === "Resolved" && (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "14px", borderRadius: "10px", marginTop: "12px" }}>
                  <h4 style={{ margin: "0 0 8px 0", color: "#16a34a" }}>✅ Issue Resolved by Authority</h4>

                  {item.resolutionImage && (
                    <div style={{ marginBottom: "10px" }}>
                      <p style={{ fontSize: "12px", margin: "0 0 4px 0", color: "#334155" }}><strong>Resolution Proof Photo:</strong></p>
                      <img src={item.resolutionImage} alt="Resolution Proof" style={{ width: "100%", maxHeight: "180px", objectFit: "cover", borderRadius: "8px", border: "2px solid #16a34a" }} />
                    </div>
                  )}

                  {/* Rating Logic */}
                  {item.userRating ? (
                    <div style={{ background: "white", padding: "10px", borderRadius: "8px", marginTop: "8px" }}>
                      <p style={{ margin: 0, fontSize: "13px" }}>
                        <strong>Your Rating:</strong> {"⭐".repeat(item.userRating)} ({item.userRating}/5)
                      </p>
                      {item.userFeedback && <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#64748b" }}>"{item.userFeedback}"</p>}
                    </div>
                  ) : (
                    <div style={{ marginTop: "10px" }}>
                      <p style={{ fontSize: "12px", margin: "0 0 6px 0", fontWeight: "bold" }}>Rate the resolution quality:</p>
                      <div style={{ display: "flex", gap: "6px", marginBottom: "8px" }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatings({ ...ratings, [item.id]: star })}
                            style={{
                              width: "auto", margin: 0, padding: "4px 8px", fontSize: "14px",
                              background: ratings[item.id] === star ? "#ea580c" : "#e2e8f0",
                              color: ratings[item.id] === star ? "white" : "#334155"
                            }}
                          >
                            {star} ★
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        placeholder="Add feedback (optional)..."
                        value={feedbacks[item.id] || ""}
                        onChange={(e) => setFeedbacks({ ...feedbacks, [item.id]: e.target.value })}
                        style={{ fontSize: "12px", padding: "6px 10px", margin: "0 0 8px 0" }}
                      />

                      <button
                        type="button"
                        onClick={() => handleRatingSubmit(item.id)}
                        style={{ background: "#16a34a", padding: "6px 12px", fontSize: "12px", width: "auto", margin: 0 }}
                      >
                        Submit Rating & Feedback
                      </button>
                    </div>
                  )}

                  {/* Re-Open Button */}
                  <hr style={{ border: 0, borderTop: "1px solid #cbd5e1", margin: "12px 0" }} />
                  <button
                    type="button"
                    onClick={() => handleReopenIssue(item.id)}
                    style={{ background: "#dc2626", color: "white", fontSize: "12px", padding: "6px 12px", width: "auto", margin: 0 }}
                  >
                    🚨 Not Satisfied? Re-Open Issue
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}