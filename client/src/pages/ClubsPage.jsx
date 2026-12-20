import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";

export default function ClubsPage() {
  const { user, logout } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [form, setForm] = useState({ name: "", sport: "", description: "" });
  const [error, setError] = useState("");

  const loadClubs = () => api.get("/clubs").then(({ data }) => setClubs(data.data)).catch((err) => setError(err.response?.data?.message || "Unable to load clubs"));

  useEffect(() => {
    loadClubs();
  }, []);

  const createClub = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api.post("/clubs", form);
      setForm({ name: "", sport: "", description: "" });
      loadClubs();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create club");
    }
  };

  return (
    <main className="page">
      <header>
        <div><strong>ClubSphere</strong><span>{user?.name}</span></div>
        <button className="secondary" onClick={logout}>Logout</button>
      </header>
      <section className="grid">
        <div className="card">
          <div className="page-header">
            <h2>Your clubs</h2>
            {user?.isMainAdmin && (
              <Link className="link-button" to="/admin/membership-applications">
                Review all membership applications
              </Link>
            )}
          </div>
          {clubs.length === 0 ? <p>No clubs yet.</p> : (
            <ul>{clubs.map((club) => (
              <li key={club._id}>
                <div><strong>{club.name}</strong><span>{club.sport}</span></div>
                <div className="actions">
                  <Link className="link-button" to={`/clubs/${club._id}/profile`}>Profiles</Link>
                  <Link className="link-button" to={`/clubs/${club._id}/announcements`}>Announcements</Link>
                  <Link className="link-button" to={`/clubs/${club._id}`}>Dashboard</Link>
                  <Link className="link-button" to={`/clubs/${club._id}/events`}>Events</Link>
                  <Link className="link-button" to={`/clubs/${club._id}/training`}>Training & equipment</Link>
                  {club.membershipRole === "Club Admin" && (
                    <Link className="link-button" to={`/clubs/${club._id}/membership-applications`}>
                      Membership applications
                    </Link>
                  )}
                </div>
              </li>
            ))}</ul>
          )}
        </div>
        <div className="card">
          <h2>Create club</h2>
          <form onSubmit={createClub}>
            <label>Club name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Sport<input required value={form.sport} onChange={(e) => setForm({ ...form, sport: e.target.value })} /></label>
            <label>Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            {error && <p className="error">{error}</p>}
            <button type="submit">Create club</button>
          </form>
        </div>
      </section>
    </main>
  );
}
