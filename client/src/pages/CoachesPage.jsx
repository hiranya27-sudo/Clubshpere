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
  const [members, setMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");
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
        if (canManageCoaches) {
          requests.push(api.get(`/clubs/${clubId}/membership-applications/members?status=active&role=Member`));
        }
        const [clubResult, coachResult, memberResult] = await Promise.all(requests);
        if (!active) return;
        setClub(clubResult.data.data);
        setCoaches(coachResult.data.data);
        setMembers(memberResult?.data.data || []);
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
    const member = members.find((item) => item._id === selectedMemberId);
    if (!member) {
      setError("Select an active member to assign as coach");
      return;
    }
    try {
      await api.patch(
        `/clubs/${clubId}/membership-applications/members/${member._id}`,
        { role: "Coach" }
      );
      setSelectedMemberId("");
      setMessage(`${member.userId?.name || "Member"} is now a coach.`);
      await Promise.all([
        loadCoaches(),
        api.get(`/clubs/${clubId}/membership-applications/members?status=active&role=Member`)
          .then(({ data }) => setMembers(data.data)),
      ]);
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
      await Promise.all([
        loadCoaches(),
        canManageCoaches
          ? api.get(`/clubs/${clubId}/membership-applications/members?status=active&role=Member`)
            .then(({ data }) => setMembers(data.data))
          : Promise.resolve(),
      ]);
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
          <form className="coach-assignment-form" onSubmit={assignCoach}>
            <label>
              Assign an active member as coach
              <select
                required
                value={selectedMemberId}
                onChange={(event) => setSelectedMemberId(event.target.value)}
              >
                <option value="">
                  {members.length ? "Select a member" : "No active members available"}
                </option>
                {members.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.userId?.name || member.userId?.email || "Member"}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" disabled={!selectedMemberId}>Assign coach</button>
          </form>
        )}
      </section>
    </main>
  );
}
