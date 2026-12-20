import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";

export default function ProfilePage() {
  const { clubId } = useParams();
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;
  const [profiles, setProfiles] = useState([]);
  const [form, setForm] = useState({ phone: "", position: "", jerseyNumber: "", bio: "" });
  const [editingProfileId, setEditingProfileId] = useState("");
  const [memberProfileForm, setMemberProfileForm] = useState({ phone: "", position: "", jerseyNumber: "", bio: "" });
  const [memberProfileError, setMemberProfileError] = useState("");
  const [memberProfileMessage, setMemberProfileMessage] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState([]);
  const [memberError, setMemberError] = useState("");
  const [isClubAdmin, setIsClubAdmin] = useState(false);

  const loadProfiles = useCallback((query = "?limit=100") =>
    api
      .get(`/clubs/${clubId}/profiles${query}`)
      .then(({ data }) => {
        setProfiles(data.data);
        const ownProfile = data.data.find((profile) =>
          String(profile.userId?._id || profile.userId) === String(currentUserId)
        );
        if (ownProfile) {
          setForm({
            phone: ownProfile.phone || "",
            position: ownProfile.position || "",
            jerseyNumber: ownProfile.jerseyNumber ?? "",
            bio: ownProfile.bio || "",
          });
        }
      })
      .catch((err) => setError(err.response?.data?.message || "Unable to load profiles")),
  [clubId, currentUserId]);

  const loadMembers = useCallback(() =>
    api
      .get(`/clubs/${clubId}/membership-applications/members`)
      .then(({ data }) => {
        setMembers(data.data);
        setIsClubAdmin(true);
      })
      .catch((err) => {
        if (err.response?.status === 403) {
          setMembers([]);
          setIsClubAdmin(false);
          return;
        }
        setMemberError(err.response?.data?.message || "Unable to load members");
      }),
  [clubId]);

  useEffect(() => {
    loadProfiles();
    loadMembers();
  }, [clubId, loadMembers, loadProfiles]);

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
      await loadProfiles();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save profile");
    }
  };

  const editMemberProfile = (profile) => {
    setEditingProfileId(profile._id);
    setMemberProfileForm({
      phone: profile.phone || "",
      position: profile.position || "",
      jerseyNumber: profile.jerseyNumber ?? "",
      bio: profile.bio || "",
    });
    setMemberProfileError("");
    setMemberProfileMessage("");
  };

  const saveMemberProfile = async (event, profileId) => {
    event.preventDefault();
    setMemberProfileError("");
    setMemberProfileMessage("");
    if (memberProfileForm.phone && !/^[+\d\s()-]{7,20}$/.test(memberProfileForm.phone)) {
      setMemberProfileError("Enter a valid phone number");
      return;
    }
    if (memberProfileForm.jerseyNumber !== "" &&
        (!Number.isInteger(Number(memberProfileForm.jerseyNumber)) || Number(memberProfileForm.jerseyNumber) < 0)) {
      setMemberProfileError("Jersey number must be a positive whole number");
      return;
    }
    try {
      await api.patch(`/clubs/${clubId}/profiles/${profileId}`, memberProfileForm);
      setMemberProfileMessage("Member profile updated");
      setEditingProfileId("");
      await loadProfiles();
    } catch (err) {
      setMemberProfileError(err.response?.data?.message || "Unable to update member profile");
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
          <label>Search members
            <input value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <button type="button" className="secondary" onClick={() => loadProfiles(search ? `?search=${encodeURIComponent(search)}&limit=100` : "?limit=100")}>Search</button>
          {profiles.length === 0 ? <p>No profiles yet.</p> : (
            <ul>
              {profiles.map((profile) => (
                <li key={profile._id}>
                  <div>
                    <strong>{profile.userId?.name || "Member"}</strong>
                    <span>{profile.position || "No position"}{profile.jerseyNumber !== undefined ? ` #${profile.jerseyNumber}` : ""}</span>
                  </div>
                  {isClubAdmin && (
                    editingProfileId === profile._id ? (
                      <form onSubmit={(event) => saveMemberProfile(event, profile._id)}>
                        <label>Phone<input type="tel" value={memberProfileForm.phone} onChange={(event) => setMemberProfileForm({ ...memberProfileForm, phone: event.target.value })} /></label>
                        <label>Position<input maxLength={80} value={memberProfileForm.position} onChange={(event) => setMemberProfileForm({ ...memberProfileForm, position: event.target.value })} /></label>
                        <label>Jersey number<input type="number" min="0" step="1" value={memberProfileForm.jerseyNumber} onChange={(event) => setMemberProfileForm({ ...memberProfileForm, jerseyNumber: event.target.value })} /></label>
                        <label>Bio<textarea maxLength={500} value={memberProfileForm.bio} onChange={(event) => setMemberProfileForm({ ...memberProfileForm, bio: event.target.value })} /></label>
                        {memberProfileError && <p className="error">{memberProfileError}</p>}
                        {memberProfileMessage && <p>{memberProfileMessage}</p>}
                        <div className="actions">
                          <button type="submit">Save changes</button>
                          <button type="button" className="secondary" onClick={() => setEditingProfileId("")}>Cancel</button>
                        </div>
                      </form>
                    ) : (
                      <button type="button" className="secondary" onClick={() => editMemberProfile(profile)}>
                        Edit profile
                      </button>
                    )
                  )}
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
    </main>
  );
}
