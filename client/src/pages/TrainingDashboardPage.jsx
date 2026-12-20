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
  const [sessions, setSessions] = useState([]);
  const [attendance, setAttendance] = useState({ sessions: 0, attendees: 0, absent: 0 });
  const [equipment, setEquipment] = useState(null);
  const [recentCheckIns, setRecentCheckIns] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      try {
        const [sessionResponse, equipmentResponse, attendanceResponse] = await Promise.all([
          api.get(`/clubs/${clubId}/training-sessions`),
          api.get(`/clubs/${clubId}/equipment/stats`),
          canViewAttendance
            ? api.get(`/clubs/${clubId}/attendance/summary`)
            : Promise.resolve({ data: { data: [], totals: { sessions: 0, attendees: 0, absent: 0 } } }),
        ]);
        if (!active) return;
        setSessions(canViewAttendance ? attendanceResponse.data.data : sessionResponse.data.data);
        setEquipment(equipmentResponse.data.data);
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
  }, [clubId, canViewAttendance]);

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
