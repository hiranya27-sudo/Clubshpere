import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

export default function EventsPage() {
  const { clubId } = useParams();
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    startAt: "",
    endAt: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api
      .get(`/clubs/${clubId}/events`)
      .then(({ data }) => setEvents(data.data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load events"));
  }, [clubId]);

  const createEvent = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (new Date(form.endAt) < new Date(form.startAt)) {
      setError("End date must be after the start date");
      return;
    }
    try {
      const { data } = await api.post(`/clubs/${clubId}/events`, form);
      setEvents((current) => [...current, data.data].sort((a, b) => new Date(a.startAt) - new Date(b.startAt)));
      setForm({ title: "", description: "", location: "", startAt: "", endAt: "" });
      setMessage("Event created");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create event");
    }
  };

  const checkIn = async (eventId) => {
    setError("");
    setMessage("");
    try {
      await api.post(`/clubs/${clubId}/events/${eventId}/attendance/check-in`);
      setMessage("Checked in successfully");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to check in");
    }
  };

  return (
    <main className="page">
      <header>
        <div><strong>Club events</strong><span>Schedule and attendance</span></div>
        <Link className="link-button" to="/clubs">Back to clubs</Link>
      </header>
      <section className="grid">
        <div className="card">
          <h2>Upcoming events</h2>
          {events.length === 0 ? <p>No events yet.</p> : (
            <ul>
              {events.map((item) => (
                <li key={item._id}>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{new Date(item.startAt).toLocaleString()}</span>
                    {item.location && <span>{item.location}</span>}
                  </div>
                  <button type="button" className="secondary" onClick={() => checkIn(item._id)}>Check in</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2>Create event</h2>
          <form onSubmit={createEvent}>
            <label>Title<input required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label>Description<textarea value={form.description} maxLength={1000} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label>Location<input value={form.location} maxLength={200} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
            <label>Starts<input required type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} /></label>
            <label>Ends<input required type="datetime-local" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} /></label>
            {error && <p className="error">{error}</p>}
            {message && <p>{message}</p>}
            <button type="submit">Create event</button>
          </form>
        </div>
      </section>
    </main>
  );
}
