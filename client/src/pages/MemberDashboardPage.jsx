
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import {
  connectSocket,
  disconnectSocket,
  joinClubRoom,
} from "../sockets/socket";
import "./MemberDashboardPage.css";

export default function MemberDashboardPage() {
  const { clubId } = useParams();

  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState({
    title: "",
    content: "",
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    try {
      const [statsResult, notificationResult, announcementResult] =
        await Promise.all([
          api.get(`/clubs/${clubId}/membership-applications/stats`),
          api.get(`/clubs/${clubId}/notifications`),
          api.get(`/clubs/${clubId}/announcements`),
        ]);

      setStats(statsResult.data.data);
      setNotifications(notificationResult.data.data);
      setAnnouncements(announcementResult.data.data);
      setError("");
    } catch (loadError) {
      setError(
        loadError.response?.data?.message ||
          "Unable to load dashboard"
      );
    }
  };

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      setIsLoading(true);

      try {
        const [statsResult, notificationResult, announcementResult] =
          await Promise.all([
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
        if (active) {
          setError(
            loadError.response?.data?.message ||
              "Unable to load dashboard"
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchDashboard();

    const token = localStorage.getItem("clubsphere_token");

    if (!token) {
      return () => {
        active = false;
      };
    }

    const socket = connectSocket(token);

    joinClubRoom(clubId);

    socket.on("announcement:new", (payload) => {
      setAnnouncements((current) => [
        payload.announcement,
        ...current,
      ]);
    });

    socket.on("notification:new", (payload) => {
      setNotifications((current) => [
        payload.notification,
        ...current,
      ]);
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
    setError("");

    try {
      await api.post(`/clubs/${clubId}/announcements`, form);

      setForm({
        title: "",
        content: "",
      });

      await load();
    } catch (publishError) {
      setError(
        publishError.response?.data?.message ||
          "Unable to publish announcement"
      );
    }
  };

  const markRead = async (notificationId) => {
    try {
      await api.patch(
        `/clubs/${clubId}/notifications/${notificationId}/read`
      );

      setNotifications((current) =>
        current.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update notification"
      );
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch(
        `/clubs/${clubId}/notifications/read-all`
      );

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update notifications"
      );
    }
  };

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  return (
    <main className="page member-dashboard-page">
      <header className="member-dashboard-header">
        <div>
          <h1>Membership dashboard</h1>
          <p>{unreadCount} unread notifications</p>
        </div>

        <Link className="link-button" to="/clubs">
          Back to clubs
        </Link>
      </header>

      {error && (
        <p className="error dashboard-error" role="alert">
          {error}
        </p>
      )}

      {isLoading && (
        <div className="card dashboard-empty" role="status">
          Loading dashboard...
        </div>
      )}

      {!isLoading && stats && (
        <section className="grid member-dashboard-stats">
          <div className="card member-dashboard-stat">
            <h2>Total memberships</h2>

            <strong className="dashboard-stat-value">
              {stats.totals.memberships}
            </strong>

            <div className="dashboard-stat-breakdown">
              <span>Active: {stats.memberships.active}</span>
              <span>Suspended: {stats.memberships.suspended}</span>
            </div>
          </div>

          <div className="card member-dashboard-stat">
            <h2>Total applications</h2>

            <strong className="dashboard-stat-value">
              {stats.totals.applications}
            </strong>

            <div className="dashboard-stat-breakdown">
              <span>Pending: {stats.applications.pending}</span>
              <span>Approved: {stats.applications.approved}</span>
              <span>Rejected: {stats.applications.rejected}</span>
            </div>
          </div>
        </section>
      )}

      <section className="grid member-dashboard-content">
        <div className="card">
          <div className="dashboard-section-heading">
            <h2>Notifications</h2>

            <span className="dashboard-count">
              {unreadCount} unread
            </span>
          </div>

          <button
            className="secondary"
            onClick={markAllRead}
            disabled={isLoading || unreadCount === 0}
          >
            Mark all read
          </button>

          {!isLoading && notifications.length === 0 && (
            <div className="dashboard-empty">
              {stats
                ? "You have no notifications yet."
                : "Notification data is unavailable."}
            </div>
          )}

          {!isLoading && (
            <ul className="member-dashboard-list">
              {notifications.map((notification) => (
                <li
                  key={notification._id}
                  className={
                    notification.isRead
                      ? ""
                      : "dashboard-unread"
                  }
                >
                  <div>
                    <strong>{notification.title}</strong>
                    <span>{notification.message}</span>
                  </div>

                  {!notification.isRead && (
                    <button
                      onClick={() => markRead(notification._id)}
                    >
                      Mark read
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="dashboard-section-heading">
            <h2>Announcements</h2>

            <span className="dashboard-count">
              {announcements.length} posts
            </span>
          </div>

          <form onSubmit={publish}>
            <label>
              Title
              <input
                required
                placeholder="Announcement title"
                value={form.title}
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Message
              <textarea
                required
                placeholder="Write your announcement..."
                value={form.content}
                onChange={(event) =>
                  setForm({
                    ...form,
                    content: event.target.value,
                  })
                }
              />
            </label>

            <button type="submit">
              Publish announcement
            </button>
          </form>

          {!isLoading && announcements.length === 0 && (
            <div className="dashboard-empty">
              {stats
                ? "No announcements have been published yet."
                : "Announcement data is unavailable."}
            </div>
          )}

          {!isLoading && (
            <ul className="member-dashboard-list dashboard-announcements">
              {announcements.map((announcement) => (
                <li key={announcement._id}>
                  <strong>{announcement.title}</strong>
                  <span>{announcement.content}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
