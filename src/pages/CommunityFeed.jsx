import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, getDocs, updateDoc, doc, query, orderBy, arrayUnion } from "firebase/firestore";

export default function CommunityFeed() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});

  useEffect(() => {
    fetchComplaints();
  }, []);

  async function fetchComplaints() {
    try {
      const q = query(collection(db, "complaints"), orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setComplaints(list);
    } catch (err) {
      console.error("Error fetching feed:", err);
    } finally {
      setLoading(false);
    }
  }

  // Handle Upvote
  async function handleUpvote(id, currentUpvotes = 1) {
    try {
      const docRef = doc(db, "complaints", id);
      const newCount = currentUpvotes + 1;
      await updateDoc(docRef, { upvotes: newCount });

      setComplaints((prev) =>
        prev.map((item) => (item.id === id ? { ...item, upvotes: newCount } : item))
      );
    } catch (err) {
      alert("Failed to upvote.");
    }
  }

  // Handle Comment Submission
  async function handleAddComment(id) {
    const text = commentInputs[id];
    if (!text || !text.trim()) return;

    try {
      const docRef = doc(db, "complaints", id);
      const newComment = {
        text: text.trim(),
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      await updateDoc(docRef, {
        comments: arrayUnion(newComment)
      });

      setComplaints((prev) =>
        prev.map((item) => {
          if (item.id === id) {
            const updatedComments = item.comments ? [...item.comments, newComment] : [newComment];
            return { ...item, comments: updatedComments };
          }
          return item;
        })
      );

      setCommentInputs((prev) => ({ ...prev, [id]: "" }));
    } catch (err) {
      alert("Failed to add comment.");
    }
  }

  if (loading) return <div className="loading-text">Loading public issues...</div>;

  return (
    <div className="feed-container" style={{ maxWidth: "800px", margin: "0 auto", padding: "20px" }}>
      <h2>🌐 Community Feed</h2>
      {complaints.length === 0 ? (
        <p>No complaints reported yet.</p>
      ) : (
        <div className="feed-list" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {complaints.map((item) => (
            <div className="feed-card" key={item.id} style={{ background: "white", padding: "18px", borderRadius: "14px", border: "1px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
              <div className="feed-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="feed-category" style={{ fontWeight: "bold", color: "#ea580c" }}>{item.category}</span>
                <span className={`badge badge-${item.status.toLowerCase()}`}>{item.status}</span>
              </div>
              
              <p className="feed-description" style={{ margin: "12px 0", color: "#334155" }}>{item.description}</p>

              {item.imageUrl && (
                <div style={{ marginBottom: "12px" }}>
                  <img
                    src={item.imageUrl}
                    alt="Issue Proof"
                    style={{ width: "100%", maxHeight: "250px", objectFit: "cover", borderRadius: "10px" }}
                  />
                </div>
              )}

              <div className="feed-meta" style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748b", marginBottom: "12px" }}>
                <span>📍 {item.manualAddress || (item.lat ? `${item.lat.toFixed(3)}, ${item.lng.toFixed(3)}` : "Location N/A")}</span>
                <span>🏢 {item.department}</span>
              </div>

              <hr style={{ border: "0", borderTop: "1px solid #f1f5f9", margin: "12px 0" }} />

              {/* UPVOTE & ACTION BAR */}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                <button
                  type="button"
                  onClick={() => handleUpvote(item.id, item.upvotes || 1)}
                  style={{
                    width: "auto",
                    margin: 0,
                    padding: "6px 14px",
                    background: "#f0fdf4",
                    color: "#16a34a",
                    border: "1px solid #bbf7d0",
                    fontWeight: "bold",
                    fontSize: "13px"
                  }}
                >
                  👍 Upvote ({item.upvotes || 1})
                </button>
              </div>

              {/* COMMENTS SECTION */}
              <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px" }}>
                <h4 style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#475569" }}>
                  💬 Public Discussion ({item.comments?.length || 0})
                </h4>

                {/* Display existing comments */}
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "150px", overflowY: "auto", marginBottom: "8px" }}>
                  {item.comments && item.comments.length > 0 ? (
                    item.comments.map((c, index) => (
                      <div key={index} style={{ background: "white", padding: "6px 10px", borderRadius: "6px", fontSize: "12px", border: "1px solid #e2e8f0" }}>
                        <span style={{ color: "#334155" }}>{c.text}</span>
                        <span style={{ float: "right", color: "#94a3b8", fontSize: "10px" }}>{c.createdAt}</span>
                      </div>
                    ))
                  ) : (
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>No comments yet. Be the first to discuss!</span>
                  )}
                </div>

                {/* Add new comment */}
                <div style={{ display: "flex", gap: "6px" }}>
                  <input
                    type="text"
                    value={commentInputs[item.id] || ""}
                    onChange={(e) => setCommentInputs({ ...commentInputs, [item.id]: e.target.value })}
                    placeholder="Write a comment..."
                    style={{ margin: 0, fontSize: "12px", padding: "6px 10px" }}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(item.id)}
                    style={{ width: "auto", margin: 0, padding: "0 14px", fontSize: "12px", background: "#ea580c" }}
                  >
                    Post
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}