import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";

export default function CoachesPage() {
  const { clubId } = useParams();
  const { memberships } = useAuth();
  const membership = memberships.find((item) =>
    String(item.clubId?._id || item.clubId) === String(clubId)
  );
  const canManageCoaches = membership?.role === "Club Admin";
  const [club, setClub] = useState(null);
  const [coaches, setCoaches] = useState([]);
  const [coachForm, setCoachForm] = useState({
    name: "",
    email: "",
    phone: "",
    position: "",
    bio: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCoaches = async () => {
    const { data } = await api.get(`/clubs/${clubId}/membership-applications/coaches`);
    setCoaches(data.data);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const requests = [
          api.get(`/clubs/${clubId}`),
          api.get(`/clubs/${clubId}/membership-applications/coaches`),
        ];
        const [clubResult, coachResult] = await Promise.all(requests);
        if (!active) return;
        setClub(clubResult.data.data);
        setCoaches(coachResult.data.data);
        setError("");
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || "Unable to load coaches");
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [clubId, canManageCoaches]);

  const assignCoach = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!coachForm.name.trim() || !coachForm.email.trim()) {
      setError("Coach name and email are required");
      return;
    }
    try {
      const { data } = await api.post(
        `/clubs/${clubId}/membership-applications/coaches`,
        coachForm
      );
      setCoachForm({ name: "", email: "", phone: "", position: "", bio: "" });
      setMessage(
        data.data.temporaryPassword
          ? `${data.data.coach.name} was registered. Temporary password: ${data.data.temporaryPassword}`
          : `${data.data.coach.name} was registered and assigned to this club.`
      );
      await loadCoaches();
    } catch (assignError) {
      setError(assignError.response?.data?.message || "Unable to assign coach");
    }
  };

  const removeCoach = async (coach) => {
    setError("");
    setMessage("");
    try {
      await api.patch(
        `/clubs/${clubId}/membership-applications/members/${coach._id}`,
        { role: "Member" }
      );
      setMessage(`${coach.userId?.name || "Coach"} is no longer a coach.`);
      await loadCoaches();
    } catch (removeError) {
      setError(removeError.response?.data?.message || "Unable to remove coach");
    }
  };

  return (
    <main className="page">
      <header>
        <div>
          <strong>{club?.sport || "Sport"} coaches</strong>
          <span>{club?.name || "Club"} coaching staff</span>
        </div>
        <Link className="link-button" to="/clubs">Back to clubs</Link>
      </header>
      {error && <p className="error">{error}</p>}
      {message && <p className="success-message">{message}</p>}
      <section className="card coach-section">
        <div className="coach-section-heading">
          <div>
            <p className="eyebrow">Club coaching staff</p>
            <h2>Coaches</h2>
          </div>
          <span className="badge">{coaches.length} {coaches.length === 1 ? "coach" : "coaches"}</span>
        </div>
        {coaches.length === 0 ? (
          <p className="empty">No coaches are assigned to this club yet.</p>
        ) : (
          <div className="coach-grid">
            {coaches.map((coach) => (
              <article className="coach-card" key={coach._id}>
                <div className="coach-card-heading">
                  <div className="coach-avatar" aria-hidden="true">
                    {(coach.userId?.name || "Coach").split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}
                  </div>
                  <div>
                    <h3>{coach.userId?.name || "Coach"}</h3>
                    <span>{coach.profile?.position || `${club?.sport || "Sport"} coach`}</span>
                  </div>
                </div>
                {coach.profile?.bio && <p>{coach.profile.bio}</p>}
                {coach.userId?.email && <span className="coach-email">{coach.userId.email}</span>}
                {canManageCoaches && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => removeCoach(coach)}
                  >
                    Remove coach
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
        {canManageCoaches && (
          <form className="coach-assignment-form coach-registration-form" onSubmit={assignCoach}>
            <div className="coach-form-heading">
              <div>
                <p className="eyebrow">Coach registration</p>
                <h3>Add a coach</h3>
              </div>
              <span>Creates a coach login and club profile</span>
            </div>
            <div className="coach-form-grid">
              <label>Full name
                <input required maxLength={100} value={coachForm.name} onChange={(event) => setCoachForm({ ...coachForm, name: event.target.value })} />
              </label>
              <label>Email
                <input required type="email" value={coachForm.email} onChange={(event) => setCoachForm({ ...coachForm, email: event.target.value })} />
              </label>
              <label>Phone
                <input type="tel" value={coachForm.phone} onChange={(event) => setCoachForm({ ...coachForm, phone: event.target.value })} />
              </label>
              <label>Specialization / position
                <input required maxLength={100} placeholder="e.g. Badminton head coach" value={coachForm.position} onChange={(event) => setCoachForm({ ...coachForm, position: event.target.value })} />
              </label>
              <label className="coach-bio-field">Short profile
                <textarea maxLength={500} value={coachForm.bio} onChange={(event) => setCoachForm({ ...coachForm, bio: event.target.value })} />
              </label>
            </div>
            <button type="submit">Register coach</button>
          </form>
        )}
      </section>
    </main>
  );
}
