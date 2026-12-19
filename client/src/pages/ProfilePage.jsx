<<<<<<< HEAD
import { useCallback, useEffect, useState } from "react";
=======
import { useEffect, useState } from "react";
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

export default function ProfilePage() {
  const { clubId } = useParams();
  const [profiles, setProfiles] = useState([]);
  const [form, setForm] = useState({ phone: "", position: "", jerseyNumber: "", bio: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
<<<<<<< HEAD
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState([]);
  const [memberError, setMemberError] = useState("");

  const loadProfiles = useCallback((query = "") =>
    api
      .get(`/clubs/${clubId}/profiles${query}`)
      .then(({ data }) => setProfiles(data.data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load profiles")),
  [clubId]);

  const loadMembers = useCallback(() =>
    api
      .get(`/clubs/${clubId}/membership-applications/members`)
      .then(({ data }) => setMembers(data.data))
      .catch((err) => setMemberError(err.response?.data?.message || "Unable to load members")),
  [clubId]);

  useEffect(() => {
    loadProfiles();
    loadMembers();
  }, [clubId, loadMembers, loadProfiles]);
=======

  useEffect(() => {
    api
      .get(`/clubs/${clubId}/profiles`)
      .then(({ data }) => setProfiles(data.data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load profiles"));
  }, [clubId]);
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b

  const saveProfile = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (form.phone && !/^[+\d\s()-]{7,20}$/.test(form.phone)) {
      setError("Enter a valid phone number");
      return;
    }
    if (form.jerseyNumber !== "" && (!Number.isInteger(Number(form.jerseyNumber)) || Number(form.jerseyNumber) < 0)) {
      setError("Jersey number must be a positive whole number");
      return;
    }

    try {
      await api.post(`/clubs/${clubId}/profiles`, form);
      setMessage("Profile saved");
      const { data } = await api.get(`/clubs/${clubId}/profiles`);
      setProfiles(data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save profile");
    }
  };

  return (
    <main className="page">
      <header>
        <div><strong>Member profiles</strong><span>Club membership</span></div>
        <Link className="link-button" to="/clubs">Back to clubs</Link>
      </header>
      <section className="grid">
        <div className="card">
          <h2>Club members</h2>
<<<<<<< HEAD
          <label>Search members
            <input value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <button type="button" className="secondary" onClick={() => loadProfiles(search ? `?search=${encodeURIComponent(search)}&limit=100` : "?limit=100")}>Search</button>
=======
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
          {profiles.length === 0 ? <p>No profiles yet.</p> : (
            <ul>
              {profiles.map((profile) => (
                <li key={profile._id}>
                  <div>
                    <strong>{profile.userId?.name || "Member"}</strong>
                    <span>{profile.position || "No position"}{profile.jerseyNumber !== undefined ? ` #${profile.jerseyNumber}` : ""}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2>My profile</h2>
          <form onSubmit={saveProfile}>
            <label>Phone<input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label>Position<input value={form.position} maxLength={80} onChange={(e) => setForm({ ...form, position: e.target.value })} /></label>
            <label>Jersey number<input type="number" min="0" step="1" value={form.jerseyNumber} onChange={(e) => setForm({ ...form, jerseyNumber: e.target.value })} /></label>
            <label>Bio<textarea required maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
            {error && <p className="error">{error}</p>}
            {message && <p>{message}</p>}
            <button type="submit">Save profile</button>
          </form>
        </div>
      </section>
<<<<<<< HEAD
      {members.length > 0 && (
        <section className="card" style={{ marginTop: "20px" }}>
          <h2>Membership management</h2>
          {memberError && <p className="error">{memberError}</p>}
          <ul>
            {members.map((membership) => (
              <li key={membership._id}>
                <div>
                  <strong>{membership.userId?.name || "Member"}</strong>
                  <span>{membership.role} - {membership.status}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
=======
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
    </main>
  );
}
