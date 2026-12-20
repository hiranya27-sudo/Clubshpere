import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { connectSocket, disconnectSocket, joinClubRoom } from "../sockets/socket";

export default function TrainingDashboardPage() {
  const { clubId } = useParams();
  const { memberships } = useAuth();
  const membership = memberships.find((item) => item.clubId?._id === clubId);
  const canViewAttendance = ["Club Admin", "Coach"].includes(membership?.role);
  const canManageEquipment = membership?.role === "Club Admin";
  const canManageCoaches = membership?.role === "Club Admin";
  const [sessions, setSessions] = useState([]);
  const [attendance, setAttendance] = useState({ sessions: 0, attendees: 0, absent: 0 });
  const [equipment, setEquipment] = useState(null);
  const [equipmentItems, setEquipmentItems] = useState([]);
  const [equipmentForm, setEquipmentForm] = useState({ name: "", category: "", totalQuantity: "" });
  const [equipmentMessage, setEquipmentMessage] = useState("");
  const [coaches, setCoaches] = useState([]);
  const [eligibleCoaches, setEligibleCoaches] = useState([]);
  const [selectedCoachId, setSelectedCoachId] = useState("");
  const [coachMessage, setCoachMessage] = useState("");
  const [recentCheckIns, setRecentCheckIns] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      try {
        const [sessionResponse, equipmentResponse, itemsResponse, coachesResponse, attendanceResponse, membersResponse] = await Promise.all([
          api.get(`/clubs/${clubId}/training-sessions`),
          api.get(`/clubs/${clubId}/equipment/stats`),
          api.get(`/clubs/${clubId}/equipment`),
          api.get(`/clubs/${clubId}/membership-applications/coaches`),
          canViewAttendance
            ? api.get(`/clubs/${clubId}/attendance/summary`)
            : Promise.resolve({ data: { data: [], totals: { sessions: 0, attendees: 0, absent: 0 } } }),
          canManageCoaches
            ? api.get(`/clubs/${clubId}/membership-applications/members?status=active&role=Member`)
            : Promise.resolve({ data: { data: [] } }),
        ]);
        if (!active) return;
        setSessions(canViewAttendance ? attendanceResponse.data.data : sessionResponse.data.data);
        setEquipment(equipmentResponse.data.data);
        setEquipmentItems(itemsResponse.data.data);
        setCoaches(coachesResponse.data.data);
        setEligibleCoaches(membersResponse.data.data);
        setAttendance(attendanceResponse.data.totals);
        setError("");
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || "Unable to load training dashboard");
      }
    };
    fetchDashboard();
    return () => {
      active = false;
    };
  }, [clubId, canViewAttendance, canManageCoaches]);

  useEffect(() => {
    const token = localStorage.getItem("clubsphere_token");
    if (!token) return undefined;
    const socket = connectSocket(token);
    joinClubRoom(clubId).then((result) => {
      if (!result.ok) setError(result.message || "Unable to join live club updates");
    });
    const onTrainingUpdated = (session) => {
      setSessions((current) => {
        const exists = current.some((item) => item._id === session._id);
        const next = exists
          ? current.map((item) => item._id === session._id ? { ...item, ...session } : item)
          : [session, ...current];
        return next.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
      });
    };
    const onAttendanceCreated = (record) => {
      if (!record.sessionId) return;
      const sessionId = typeof record.sessionId === "object" ? record.sessionId._id : record.sessionId;
      setSessions((current) => current.map((session) => {
        if (session._id !== sessionId || !session.attendance) return session;
        const present = ["present", "late"].includes(record.attendanceStatus || record.status);
        return {
          ...session,
          attendance: {
            ...session.attendance,
            total: session.attendance.total + 1,
            present: session.attendance.present + (present ? 1 : 0),
            absent: session.attendance.absent + (record.attendanceStatus === "absent" ? 1 : 0),
            late: session.attendance.late + (record.attendanceStatus === "late" ? 1 : 0),
          },
        };
      }));
      setAttendance((current) => ({
        ...current,
        attendees: current.attendees + (["present", "late"].includes(record.attendanceStatus || record.status) ? 1 : 0),
      }));
      setRecentCheckIns((current) => [record, ...current.filter((item) => item._id !== record._id)].slice(0, 5));
    };
    socket.on("training:updated", onTrainingUpdated);
    socket.on("attendance:created", onAttendanceCreated);
    return () => {
      socket.off("training:updated", onTrainingUpdated);
      socket.off("attendance:created", onAttendanceCreated);
      socket.emit("club:leave", clubId);
      disconnectSocket();
    };
  }, [clubId]);

  const checkIn = async (sessionId) => {
    setError("");
    try {
      await api.post(`/clubs/${clubId}/attendance/qr`, { sessionId });
    } catch (checkInError) {
      setError(checkInError.response?.data?.message || "Unable to check in");
    }
  };

  const addEquipment = async (event) => {
    event.preventDefault();
    setError("");
    setEquipmentMessage("");
    try {
      await api.post(`/clubs/${clubId}/equipment`, {
        ...equipmentForm,
        totalQuantity: Number(equipmentForm.totalQuantity),
      });
      const [statsResponse, itemsResponse] = await Promise.all([
        api.get(`/clubs/${clubId}/equipment/stats`),
        api.get(`/clubs/${clubId}/equipment`),
      ]);
      setEquipment(statsResponse.data.data);
      setEquipmentItems(itemsResponse.data.data);
      setEquipmentForm({ name: "", category: "", totalQuantity: "" });
      setEquipmentMessage("Equipment added");
    } catch (addError) {
      setError(addError.response?.data?.message || "Unable to add equipment");
    }
  };

  const refreshCoaches = async () => {
    const [coachesResponse, membersResponse] = await Promise.all([
      api.get(`/clubs/${clubId}/membership-applications/coaches`),
      canManageCoaches
        ? api.get(`/clubs/${clubId}/membership-applications/members?status=active&role=Member`)
        : Promise.resolve({ data: { data: [] } }),
    ]);
    setCoaches(coachesResponse.data.data);
    setEligibleCoaches(membersResponse.data.data);
  };

  const assignCoach = async (event) => {
    event.preventDefault();
    setError("");
    setCoachMessage("");
    const member = eligibleCoaches.find((item) => item._id === selectedCoachId);
    if (!member) {
      setError("Select an active member to assign as coach");
      return;
    }
    try {
      await api.patch(`/clubs/${clubId}/membership-applications/members/${member._id}`, { role: "Coach" });
      setSelectedCoachId("");
      setCoachMessage(`${member.userId?.name || "Member"} is now a coach.`);
      await refreshCoaches();
    } catch (assignError) {
      setError(assignError.response?.data?.message || "Unable to assign coach");
    }
  };

  const removeCoach = async (coach) => {
    setError("");
    setCoachMessage("");
    try {
      await api.patch(`/clubs/${clubId}/membership-applications/members/${coach._id}`, { role: "Member" });
      setCoachMessage(`${coach.userId?.name || "Coach"} is no longer a coach.`);
      await refreshCoaches();
    } catch (removeError) {
      setError(removeError.response?.data?.message || "Unable to remove coach role");
    }
  };
  return (
    <main className="page">
      <header>
        <div><strong>Training & equipment dashboard</strong><span>Attendance updates live for this club</span></div>
        <Link className="link-button" to="/clubs">Back to clubs</Link>
      </header>
      {error && <p className="error">{error}</p>}
      {canViewAttendance && (
        <section className="grid">
          <div className="card stat-card"><h2>Training sessions</h2><strong>{attendance.sessions}</strong></div>
          <div className="card stat-card"><h2>Present check-ins</h2><strong>{attendance.attendees}</strong></div>
          <div className="card stat-card"><h2>Absent</h2><strong>{attendance.absent}</strong></div>
        </section>
      )}
      {equipment && (
        <section className="grid">
          <div className="card stat-card"><h2>Equipment items</h2><strong>{equipment.itemCount}</strong></div>
          <div className="card stat-card"><h2>Available stock</h2><strong>{equipment.availableQuantity} / {equipment.totalQuantity}</strong><p>{equipment.allocatedQuantity} currently allocated</p></div>
          <div className="card stat-card"><h2>Low stock</h2><strong>{equipment.lowStockItems.length}</strong><p>{equipment.lowStockItems.map((item) => item.name).join(", ") || "No low-stock items"}</p></div>
        </section>
      )}
      <section className="grid">
        <div className="card dashboard-card">
          <h2>Training equipment inventory</h2>
          {equipmentItems.length === 0 ? <p className="empty">No equipment has been added.</p> : (
            <ul>{equipmentItems.map((item) => (
              <li key={item._id}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.category || "General"} - {item.condition || "good"}</span>
                  <span>{item.availableQuantity} available of {item.totalQuantity} total</span>
                </div>
              </li>
            ))}</ul>
          )}
          {canManageEquipment && (
            <form onSubmit={addEquipment}>
              <h3>Add training equipment</h3>
              <label>Name<input required maxLength={120} value={equipmentForm.name} onChange={(event) => setEquipmentForm({ ...equipmentForm, name: event.target.value })} /></label>
              <label>Category<input maxLength={100} value={equipmentForm.category} onChange={(event) => setEquipmentForm({ ...equipmentForm, category: event.target.value })} /></label>
              <label>Total quantity<input required type="number" min="0" step="1" value={equipmentForm.totalQuantity} onChange={(event) => setEquipmentForm({ ...equipmentForm, totalQuantity: event.target.value })} /></label>
              {equipmentMessage && <p>{equipmentMessage}</p>}
              <button type="submit">Add equipment</button>
            </form>
          )}
        </div>
        <div className="card dashboard-card">
          <h2>Sport coaches</h2>
          {coaches.length === 0 ? <p className="empty">No coaches are assigned yet.</p> : (
            <ul>{coaches.map((coach) => (
              <li key={coach._id}>
                <div>
                  <strong>{coach.userId?.name || "Coach"}</strong>
                  <span>{coach.profile?.position || "Coach"}</span>
                  {coach.profile?.bio && <span>{coach.profile.bio}</span>}
                  {coach.userId?.email && <span>{coach.userId.email}</span>}
                </div>
                {canManageCoaches && (
                  <button type="button" className="secondary" onClick={() => removeCoach(coach)}>Remove coach</button>
                )}
              </li>
            ))}</ul>
          )}
          {canManageCoaches && (
            <form onSubmit={assignCoach}>
              <label>Assign active member as coach
                <select required value={selectedCoachId} onChange={(event) => setSelectedCoachId(event.target.value)}>
                  <option value="">{eligibleCoaches.length ? "Select a member" : "No active members available"}</option>
                  {eligibleCoaches.map((member) => (
                    <option key={member._id} value={member._id}>{member.userId?.name || member.userId?.email || "Member"}</option>
                  ))}
                </select>
              </label>
              {coachMessage && <p>{coachMessage}</p>}
              <button type="submit" disabled={!selectedCoachId}>Assign coach</button>
            </form>
          )}
        </div>
      </section>
      <section className="grid">
        <div className="card dashboard-card">
          <h2>{canViewAttendance ? "Coach attendance summary" : "Training sessions"}</h2>
          {sessions.length === 0 ? <p className="empty">No training sessions are scheduled.</p> : (
            <ul>{sessions.map((session) => (
              <li key={session._id}>
                <div>
                  <strong>{session.title}</strong>
                  <span>{new Date(session.startAt).toLocaleString()}</span>
                  <span>{session.coachId?.name ? `Coach: ${session.coachId.name}` : session.location}</span>
                  {canViewAttendance && session.attendance && (
                    <span>Present {session.attendance.present} · Absent {session.attendance.absent} · Total {session.attendance.total}</span>
                  )}
                </div>
                <button type="button" onClick={() => checkIn(session._id)}>QR check-in</button>
              </li>
            ))}</ul>
          )}
        </div>
        <div className="card dashboard-card">
          <h2>Live check-ins</h2>
          {recentCheckIns.length === 0 ? <p className="empty">Waiting for attendance updates…</p> : (
            <ul>{recentCheckIns.map((record) => (
              <li key={record._id}>
                <div>
                  <strong>{record.memberId?.name || "Club member"}</strong>
                  <span>{record.method || "QR"} · {new Date(record.checkInTime || record.createdAt).toLocaleTimeString()}</span>
                </div>
              </li>
            ))}</ul>
          )}
        </div>
      </section>
      {equipment?.byCategory?.length > 0 && (
        <section className="card dashboard-card">
          <h2>Stock by category</h2>
          <ul>{equipment.byCategory.map((category) => (
            <li key={category.category}><div><strong>{category.category}</strong><span>{category.availableQuantity} / {category.totalQuantity} available · {category.itemCount} items</span></div></li>
          ))}</ul>
        </section>
      )}
    </main>
  );
}
