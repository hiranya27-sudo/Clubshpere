import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

export default function AnnouncementsPage() {
  const { clubId } = useParams();
  const [announcements, setAnnouncements] = useState([]);
  const [form, setForm] = useState({ title: "", content: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAnnouncements = useCallback(() =>
    api
      .get(`/clubs/${clubId}/announcements`)
      .then(({ data }) => setAnnouncements(data.data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load announcements")),
  [clubId]);

  useEffect(() => {
    loadAnnouncements();
  }, [clubId, loadAnnouncements]);

  const createAnnouncement = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.post(`/clubs/${clubId}/announcements`, form);
      setForm({ title: "", content: "" });
      setMessage("Announcement published");
      loadAnnouncements();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to publish announcement");
    }
  };

  const deleteAnnouncement = async (announcementId) => {
    setError("");
    try {
      await api.delete(`/clubs/${clubId}/announcements/${announcementId}`);
      setAnnouncements((current) =>
        current.filter((announcement) => announcement._id !== announcementId)
      );
      setMessage("Announcement deleted");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete announcement");
    }
  };

  return (
    <main className="page">
      <header>
        <div><strong>Announcements</strong><span>Club communication</span></div>
        <Link className="link-button" to="/clubs">Back to clubs</Link>
      </header>
      <section className="grid">
        <div className="card">
          <h2>Recent announcements</h2>
          {announcements.length === 0 ? <p>No announcements yet.</p> : (
            <ul>
              {announcements.map((announcement) => (
                <li key={announcement._id}>
                  <div>
                    <strong>{announcement.title}</strong>
                    <span>{announcement.content}</span>
                  </div>
                  <button type="button" className="secondary" onClick={() => deleteAnnouncement(announcement._id)}>Delete</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2>Create announcement</h2>
          <form onSubmit={createAnnouncement}>
            <label>Title<input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
            <label>Content<textarea required maxLength={3000} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} /></label>
            {error && <p className="error">{error}</p>}
            {message && <p>{message}</p>}
            <button type="submit">Publish</button>
          </form>
        </div>
      </section>
    </main>
  );
}
