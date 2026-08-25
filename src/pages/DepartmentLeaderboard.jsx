import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";

export default function DepartmentLeaderboard() {
  const [departmentStats, setDepartmentStats] = useState([]);
  const [totalStats, setTotalStats] = useState({ total: 0, resolved: 0, avgRating: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboardData();
  }, []);

  async function fetchLeaderboardData() {
    try {
      const snapshot = await getDocs(collection(db, "complaints"));
      const docs = snapshot.docs.map((d) => d.data());

      const deptMap = {};
      let totalResolvedCount = 0;
      let totalRatingSum = 0;
      let ratedCount = 0;

      docs.forEach((item) => {
        const dept = item.department || "General Municipal";
        
        if (!deptMap[dept]) {
          deptMap[dept] = {
            name: dept,
            total: 0,
            resolved: 0,
            pending: 0,
            totalRating: 0,
            ratingCount: 0
          };
        }

        deptMap[dept].total += 1;

        if (item.status === "Resolved") {
          deptMap[dept].resolved += 1;
          totalResolvedCount += 1;
        } else {
          deptMap[dept].pending += 1;
        }

        if (item.userRating) {
          deptMap[dept].totalRating += Number(item.userRating);
          deptMap[dept].ratingCount += 1;
          totalRatingSum += Number(item.userRating);
          ratedCount += 1;
        }
      });

      // Calculate Scores and Ranks
      const processedDepts = Object.values(deptMap).map((d) => {
        const resRate = d.total > 0 ? (d.resolved / d.total) * 100 : 0;
        const avgRating = d.ratingCount > 0 ? (d.totalRating / d.ratingCount) : 0;
        
        // Performance Score Formula: 60% Weight to Resolution Rate + 40% Weight to User Rating
        const score = (resRate * 0.6) + ((avgRating / 5) * 100 * 0.4);

        return {
          ...d,
          resRate: Math.round(resRate),
          avgRating: avgRating.toFixed(1),
          score: Math.round(score)
        };
      });

      // Sort by Performance Score (Highest First)
      processedDepts.sort((a, b) => b.score - a.score);

      setDepartmentStats(processedDepts);
      setTotalStats({
        total: docs.length,
        resolved: totalResolvedCount,
        avgRating: ratedCount > 0 ? (totalRatingSum / ratedCount).toFixed(1) : "N/A"
      });
    } catch (err) {
      console.error("Error building leaderboard:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="loading-text">Calculating Public Accountability Ratings...</div>;

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "24px" }}>
      <h2>🏛️ Public Accountability & Department Rankings</h2>
      <p style={{ color: "#64748b", marginTop: "-8px", marginBottom: "24px" }}>
        Live performance monitoring and citizen satisfaction rankings across municipal authorities.
      </p>

      {/* OVERALL METRICS CARDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "32px" }}>
        <div style={{ background: "white", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
          <span style={{ fontSize: "12px", color: "#64748b", fontWeight: "bold" }}>TOTAL COMPLAINTS</span>
          <h2 style={{ margin: "6px 0 0 0", color: "#0f172a" }}>{totalStats.total}</h2>
        </div>
        <div style={{ background: "white", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
          <span style={{ fontSize: "12px", color: "#16a34a", fontWeight: "bold" }}>RESOLVED ISSUES</span>
          <h2 style={{ margin: "6px 0 0 0", color: "#16a34a" }}>{totalStats.resolved}</h2>
        </div>
        <div style={{ background: "white", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
          <span style={{ fontSize: "12px", color: "#ea580c", fontWeight: "bold" }}>OVERALL SATISFACTION</span>
          <h2 style={{ margin: "6px 0 0 0", color: "#ea580c" }}>⭐ {totalStats.avgRating} / 5</h2>
        </div>
      </div>

      {/* LEADERBOARD TABLE */}
      <div style={{ background: "white", borderRadius: "16px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ margin: 0 }}>
          <thead style={{ background: "#f8fafc" }}>
            <tr>
              <th>Rank</th>
              <th>Department</th>
              <th>Efficiency Score</th>
              <th>Resolution Rate</th>
              <th>Citizen Rating</th>
              <th>Total / Pending</th>
            </tr>
          </thead>
          <tbody>
            {departmentStats.map((dept, index) => (
              <tr key={dept.name} style={{ background: index === 0 ? "#f0fdf4" : "white" }}>
                <td style={{ fontWeight: "bold", fontSize: "16px" }}>
                  {index === 0 ? "🥇 1st" : index === 1 ? "🥈 2nd" : index === 2 ? "🥉 3rd" : `#${index + 1}`}
                </td>
                <td style={{ fontWeight: "bold", color: "#1e293b" }}>{dept.name}</td>
                <td>
                  <span style={{
                    padding: "4px 10px", borderRadius: "20px", fontSize: "12px", fontWeight: "bold",
                    background: dept.score >= 70 ? "#dcfce7" : dept.score >= 40 ? "#fef9c3" : "#fee2e2",
                    color: dept.score >= 70 ? "#166534" : dept.score >= 40 ? "#854d0e" : "#991b1b"
                  }}>
                    {dept.score} / 100
                  </span>
                </td>
                <td>
                  <div style={{ width: "100px", background: "#e2e8f0", height: "8px", borderRadius: "4px", display: "inline-block", marginRight: "8px" }}>
                    <div style={{ width: `${dept.resRate}%`, background: "#16a34a", height: "100%", borderRadius: "4px" }}></div>
                  </div>
                  <strong style={{ fontSize: "12px" }}>{dept.resRate}%</strong>
                </td>
                <td style={{ fontWeight: "bold", color: "#ea580c" }}>
                  {dept.avgRating > 0 ? `⭐ ${dept.avgRating}` : <span style={{ color: "#94a3b8" }}>No ratings</span>}
                </td>
                <td style={{ fontSize: "12px" }}>
                  <strong>{dept.total}</strong> Total (<span style={{ color: "#dc2626" }}>{dept.pending} Pending</span>)
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}