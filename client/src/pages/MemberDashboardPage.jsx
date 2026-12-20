import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { connectSocket, disconnectSocket, joinClubRoom } from "../sockets/socket";

export default function MemberDashboardPage() {
  const { clubId } = useParams();
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState({ title: "", content: "" });
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [statsResult, notificationResult, announcementResult] = await Promise.all([
        api.get(`/clubs/${clubId}/membership-applications/stats`),
        api.get(`/clubs/${clubId}/notifications`),
        api.get(`/clubs/${clubId}/announcements`),
      ]);
      setStats(statsResult.data.data);
      setNotifications(notificationResult.data.data);
      setAnnouncements(announcementResult.data.data);
      setError("");
    } catch (loadError) {
      setError(loadError.response?.data?.message || "Unable to load dashboard");
    }
  };

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      try {
        const [statsResult, notificationResult, announcementResult] = await Promise.all([
          api.get(`/clubs/${clubId}/membership-applications/stats`),
          api.get(`/clubs/${clubId}/notifications`),
          api.get(`/clubs/${clubId}/announcements`),
        ]);
        if (!active) return;
        setStats(statsResult.data.data);
        setNotifications(notificationResult.data.data);
        setAnnouncements(announcementResult.data.data);
        setError("");
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || "Unable to load dashboard");
      }
    };
    fetchDashboard();
    const token = localStorage.getItem("clubsphere_token");
    if (!token) return () => { active = false; };
    const socket = connectSocket(token);
    joinClubRoom(clubId);
    socket.on("announcement:new", (payload) => {
      setAnnouncements((current) => [payload.announcement, ...current]);
    });
    socket.on("notification:new", (payload) => {
      setNotifications((current) => [payload.notification, ...current]);
    });
    return () => {
      active = false;
      socket.off("announcement:new");
      socket.off("notification:new");
      disconnectSocket();
    };
  }, [clubId]);

  const publish = async (event) => {
    event.preventDefault();
    try {
      await api.post(`/clubs/${clubId}/announcements`, form);
      setForm({ title: "", content: "" });
      await load();
    } catch (publishError) {
      setError(publishError.response?.data?.message || "Unable to publish announcement");
    }
  };

  const markRead = async (notificationId) => {
    await api.patch(`/clubs/${clubId}/notifications/${notificationId}/read`);
    setNotifications((current) =>
      current.map((notification) =>
        notification._id === notificationId ? { ...notification, isRead: true } : notification
      )
    );
  };

  const markAllRead = async () => {
    await api.patch(`/clubs/${clubId}/notifications/read-all`);
    setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })));
  };

  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  return (
    <main className="page">
      <header>
        <div><strong>Membership dashboard</strong><span>{unreadCount} unread notifications</span></div>
        <Link className="link-button" to="/clubs">Back to clubs</Link>
      </header>
      {error && <p className="error">{error}</p>}
      {stats && (
        <section className="grid">
          <div className="card"><h2>Membership totals</h2><strong>{stats.totals.memberships}</strong><p>Active: {stats.memberships.active} | Suspended: {stats.memberships.suspended}</p></div>
          <div className="card"><h2>Applications</h2><strong>{stats.totals.applications}</strong><p>Pending: {stats.applications.pending} | Approved: {stats.applications.approved} | Rejected: {stats.applications.rejected}</p></div>
        </section>
      )}
      <section className="grid">
        <div className="card">
          <h2>Notifications</h2>
          <button className="secondary" onClick={markAllRead} disabled={unreadCount === 0}>Mark all read</button>
          <ul>
            {notifications.map((notification) => (
              <li key={notification._id} className={notification.isRead ? "" : "unread"}>
                <div><strong>{notification.title}</strong><span>{notification.message}</span></div>
                {!notification.isRead && <button onClick={() => markRead(notification._id)}>Mark read</button>}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2>Announcements</h2>
          <form onSubmit={publish}>
            <label>Title<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
            <label>Message<textarea required value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} /></label>
            <button type="submit">Publish announcement</button>
          </form>
          <ul>
            {announcements.map((announcement) => (
              <li key={announcement._id}><strong>{announcement.title}</strong><span>{announcement.content}</span></li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
