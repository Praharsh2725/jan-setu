import { useState, useEffect, useRef } from "react";
import { db } from "../firebase";
import { collection, addDoc, getDocs, updateDoc, doc, Timestamp } from "firebase/firestore";
import { assignDepartment } from "../utils/routing";
import L from "leaflet";

// Haversine formula for calculating distance between two coordinates in meters
function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return Infinity;
  const R = 6371e3; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function ComplaintForm() {
  const [category, setCategory] = useState("Pothole");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState(null);
  const [manualAddress, setManualAddress] = useState("");
  const [image, setImage] = useState(null);
  const [submittedId, setSubmittedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Duplicate Modal States
  const [duplicateIssue, setDuplicateIssue] = useState(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);

  // Map Modal States
  const [showMapModal, setShowMapModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markerRef = useRef(null);

  function handleImageUpload(e) {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Image size should be less than 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result);
      reader.readAsDataURL(file);
    }
  }

  function handleVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "hi-IN";
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setDescription((prev) => (prev ? `${prev} ${text}` : text));
    };
    recognition.start();
  }

  function getLocation() {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setManualAddress(`GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
      },
      () => alert("Location denied.")
    );
  }

  useEffect(() => {
    if (showMapModal && mapRef.current && !mapInstance.current) {
      const defaultLat = location?.lat || 28.6139;
      const defaultLng = location?.lng || 77.2090;
      const map = L.map(mapRef.current).setView([defaultLat, defaultLng], 13);
      mapInstance.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      const customIcon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41]
      });

      map.on("click", (e) => {
        const { lat, lng } = e.latlng;
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], { icon: customIcon }).addTo(map);
        }
        setLocation({ lat, lng });
        setManualAddress(`Pin: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      });

      if (location) {
        markerRef.current = L.marker([location.lat, location.lng], { icon: customIcon }).addTo(map);
      }
    }

    return () => {
      if (!showMapModal && mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
        markerRef.current = null;
      }
    };
  }, [showMapModal]);

  async function handleSearchLocation() {
    if (!searchQuery) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        setLocation({ lat, lng: lon });
        setManualAddress(data[0].display_name);
        if (mapInstance.current) {
          mapInstance.current.setView([lat, lon], 15);
        }
      }
    } catch (err) {
      alert("Error searching location.");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!description || (!location && !manualAddress.trim())) {
      alert("Please fill description and select location.");
      return;
    }

    setLoading(true);

    try {
      const snapshot = await getDocs(collection(db, "complaints"));
      let foundDuplicate = null;

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.category === category && data.status !== "Resolved") {
          if (location && data.lat && data.lng) {
            const dist = getDistanceInMeters(location.lat, location.lng, data.lat, data.lng);
            if (dist <= 150) {
              foundDuplicate = { id: docSnap.id, ...data, distance: Math.round(dist) };
            }
          }
        }
      });

      if (foundDuplicate) {
        setDuplicateIssue(foundDuplicate);
        setShowDuplicateModal(true);
        setLoading(false);
        return;
      }

      await saveNewComplaint();
    } catch (err) {
      console.error(err);
      alert("Error processing complaint.");
      setLoading(false);
    }
  }

  async function saveNewComplaint() {
    setLoading(true);
    const { department, slaDays } = assignDepartment(category);
    const now = Timestamp.now();
    const deadline = Timestamp.fromMillis(now.toMillis() + slaDays * 24 * 60 * 60 * 1000);

    const docRef = await addDoc(collection(db, "complaints"), {
      category,
      description,
      imageUrl: image || null,
      lat: location ? location.lat : null,
      lng: location ? location.lng : null,
      manualAddress: manualAddress.trim() || null,
      department,
      status: "Pending",
      upvotes: 1,
      createdAt: now,
      slaDeadline: deadline,
      escalated: false
    });

    const myComplaints = JSON.parse(localStorage.getItem("myComplaints") || "[]");
    myComplaints.push(docRef.id);
    localStorage.setItem("myComplaints", JSON.stringify(myComplaints));

    setSubmittedId(docRef.id);
    setLoading(false);
    setShowDuplicateModal(false);
  }

  async function handleUpvoteDuplicate() {
    if (!duplicateIssue) return;
    setLoading(true);

    try {
      const docRef = doc(db, "complaints", duplicateIssue.id);
      const newUpvotes = (duplicateIssue.upvotes || 1) + 1;
      await updateDoc(docRef, { upvotes: newUpvotes });

      const myComplaints = JSON.parse(localStorage.getItem("myComplaints") || "[]");
      if (!myComplaints.includes(duplicateIssue.id)) {
        myComplaints.push(duplicateIssue.id);
        localStorage.setItem("myComplaints", JSON.stringify(myComplaints));
      }

      alert(`Upvoted! This issue now has ${newUpvotes} votes. Admin notified!`);
      setSubmittedId(duplicateIssue.id);
    } catch (err) {
      alert("Failed to upvote.");
    } finally {
      setLoading(false);
      setShowDuplicateModal(false);
    }
  }

  if (submittedId) {
    return (
      <div className="card">
        <h2>Complaint Saved! ✅</h2>
        <p>Track ID / Reference ID:</p>
        <div className="id-box">{submittedId}</div>
        <p>You can check the progress anytime.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Report a Civic Issue</h2>
      <form onSubmit={handleSubmit}>
        <label>Category</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>Pothole</option>
          <option>Garbage</option>
          <option>Streetlight</option>
          <option>Water</option>
          <option>Road Damage</option>
          <option>Broken Footpath</option>
          <option>Drainage / Sewage</option>
          <option>Water Leakage</option>
          <option>Water Supply</option>
          <option>Electricity Issue</option>
          <option>Traffic Signal</option>
          <option>Illegal Parking</option>
          <option>Street Cleaning</option>
          <option>Public Toilet</option>
          <option>Stray Animals</option>
          <option>Tree / Fallen Tree</option>
          <option>Air Pollution</option>
          <option>Noise Pollution</option>
          <option>Encroachment</option>
          <option>Open Manhole</option>
          <option>Public Property Damage</option>
        </select>

        <label>Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Type your description here..."
        />

        <div style={{ textAlign: "center", margin: "12px 0 6px 0", color: "#64748b", fontSize: "12px", fontWeight: "600" }}>
          ── OR ──
        </div>

        <button
          type="button"
          onClick={handleVoiceInput}
          style={{ background: isListening ? "#dc2626" : "#ea580c", color: "white" }}
        >
          {isListening ? "🎙️ Listening..." : "🎤 Record Issue with Voice"}
        </button>

        <label style={{ marginTop: "20px" }}>📷 Attach/Click Photo</label>
        <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} />

        {image && (
          <div style={{ marginTop: "10px", textAlign: "center" }}>
            <img src={image} alt="Preview" style={{ width: "100%", maxHeight: "200px", objectFit: "cover", borderRadius: "10px" }} />
            <button type="button" onClick={() => setImage(null)} style={{ background: "#dc2626", padding: "6px", fontSize: "12px" }}>
              ❌ Remove Photo
            </button>
          </div>
        )}

        <label style={{ marginTop: "20px" }}>Location Selection</label>
        <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
          <button type="button" onClick={getLocation} style={{ flex: 1, margin: 0 }}>
            {location ? "📍 GPS Captured ✓" : "🎯 GPS Location"}
          </button>
          <button type="button" onClick={() => setShowMapModal(true)} style={{ flex: 1, margin: 0, background: "#ea580c" }}>
            🗺️ Open Map
          </button>
        </div>

        <input
          type="text"
          value={manualAddress}
          onChange={(e) => setManualAddress(e.target.value)}
          placeholder="Address or pin location..."
          style={{ marginTop: "12px" }}
        />

        <button type="submit" disabled={loading} style={{ marginTop: "24px" }}>
          {loading ? "Checking duplicates..." : "Submit Complaint"}
        </button>
      </form>

      {/* 🚀 FORMAL DUPLICATE DETECTED MODAL */}
      {showDuplicateModal && duplicateIssue && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.7)", zIndex: 2000,
          display: "flex", justifyContent: "center", alignItems: "center"
        }}>
          <div style={{
            background: "white", padding: "24px", borderRadius: "16px",
            width: "90%", maxWidth: "500px", textAlign: "center"
          }}>
            <h3 style={{ margin: "0 0 10px 0", color: "#ea580c" }}>
              ⚠️ Similar Complaint Detected Nearby
            </h3>
            
            <p style={{ fontSize: "14px", color: "#475569", lineHeight: "1.5" }}>
              A similar issue regarding <strong>{duplicateIssue.category}</strong> has already been reported approximately <strong>{duplicateIssue.distance} meters</strong> from your selected location.
            </p>

            {duplicateIssue.imageUrl && (
              <img 
                src={duplicateIssue.imageUrl} 
                alt="Existing Issue Proof" 
                style={{ width: "100%", maxHeight: "150px", objectFit: "cover", borderRadius: "10px", margin: "12px 0" }} 
              />
            )}

            <p style={{ fontSize: "13px", color: "#64748b", background: "#f8fafc", padding: "10px", borderRadius: "8px", borderLeft: "4px solid #ea580c", textAlign: "left" }}>
              <strong>Previously Reported Description:</strong><br/>
              "{duplicateIssue.description}"
            </p>

            <p style={{ fontSize: "12px", color: "#334155", fontWeight: "600", margin: "14px 0 8px 0" }}>
              Would you like to support the existing ticket to boost its resolution priority?
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
              <button type="button" onClick={handleUpvoteDuplicate} style={{ background: "#16a34a", margin: 0 }}>
                👍 Upvote Existing Issue (+1 Priority)
              </button>
              <button type="button" onClick={saveNewComplaint} style={{ background: "#64748b", margin: 0 }}>
                ➕ Proceed to Submit as New Complaint
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAP MODAL */}
      {showMapModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.6)", zIndex: 1000,
          display: "flex", justifyContent: "center", alignItems: "center"
        }}>
          <div style={{
            background: "white", padding: "20px", borderRadius: "16px",
            width: "90%", maxWidth: "600px", height: "520px", display: "flex", flexDirection: "column"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h3 style={{ margin: 0 }}>🗺️ Select Location on Map</h3>
              <button type="button" onClick={() => setShowMapModal(false)} style={{ width: "auto", margin: 0, padding: "6px 14px", background: "#cbd5e1", color: "#334155" }}>
                ✕ Close
              </button>
            </div>
            <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search location..." style={{ margin: 0 }} />
              <button type="button" onClick={handleSearchLocation} style={{ width: "auto", margin: 0, padding: "0 18px", background: "#16a34a" }}>
                Search
              </button>
            </div>
            <div ref={mapRef} style={{ flex: 1, borderRadius: "10px", width: "100%" }}></div>
            <button type="button" onClick={() => setShowMapModal(false)} style={{ marginTop: "12px", background: "#16a34a" }}>
              Confirm Location ✓
            </button>
          </div>
        </div>
      )}
    </div>
  );
}