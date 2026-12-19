import { useEffect, useState } from "react";
<<<<<<< HEAD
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
=======
import { Link } from "react-router-dom";
import { eventApi } from "../services/api";

const emptyEvent = {
  title: "",
  description: "",
  category: "Other",
  startDate: "",
  endDate: "",
  venue: "",
  capacity: "",
  status: "draft",
};

export default function EventsPage({ clubId }) {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "", status: "" });
  const [form, setForm] = useState(emptyEvent);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const loadEvents = async () => {
    if (!clubId) return;
    try {
      const result = await eventApi.list(clubId, filters);
      setEvents(result.events);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [clubId, filters.category, filters.status]);

  const submitEvent = async (event) => {
    event.preventDefault();
    try {
      await eventApi.create(clubId, {
        ...form,
        capacity: form.capacity ? Number(form.capacity) : undefined,
      });
      setForm(emptyEvent);
      setShowForm(false);
      await loadEvents();
    } catch (err) {
      setError(err.message);
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
    }
  };

  return (
<<<<<<< HEAD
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
=======
    <main>
      <header className="page-header">
        <div>
          <p className="eyebrow">Member 4</p>
          <h1>Events & tournaments</h1>
        </div>
        <button onClick={() => setShowForm((value) => !value)}>
          {showForm ? "Cancel" : "Create event"}
        </button>
      </header>

      {error && <div className="error">{error}</div>}

      <section className="filters">
        <input
          aria-label="Search events"
          placeholder="Search events"
          value={filters.search}
          onChange={(event) => setFilters({ ...filters, search: event.target.value })}
          onKeyDown={(event) => event.key === "Enter" && loadEvents()}
        />
        <select
          aria-label="Category"
          value={filters.category}
          onChange={(event) => setFilters({ ...filters, category: event.target.value })}
        >
          <option value="">All categories</option>
          <option value="Football">Football</option>
          <option value="Basketball">Basketball</option>
          <option value="Cricket">Cricket</option>
          <option value="Athletics">Athletics</option>
          <option value="Other">Other</option>
        </select>
        <select
          aria-label="Status"
          value={filters.status}
          onChange={(event) => setFilters({ ...filters, status: event.target.value })}
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </section>

      {showForm && (
        <form className="card form-grid" onSubmit={submitEvent}>
          <input required placeholder="Event title" value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <input required type="datetime-local" value={form.startDate}
            onChange={(event) => setForm({ ...form, startDate: event.target.value })} />
          <input required type="datetime-local" value={form.endDate}
            onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
          <select value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}>
            <option>Football</option><option>Basketball</option><option>Cricket</option>
            <option>Athletics</option><option>Other</option>
          </select>
          <input placeholder="Venue" value={form.venue}
            onChange={(event) => setForm({ ...form, venue: event.target.value })} />
          <input type="number" min="1" placeholder="Capacity" value={form.capacity}
            onChange={(event) => setForm({ ...form, capacity: event.target.value })} />
          <textarea placeholder="Description" value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })} />
          <button type="submit">Save event</button>
        </form>
      )}

      <section className="event-grid">
        {events.map((item) => (
          <article className="card event-card" key={item._id}>
            <span className="badge">{item.category}</span>
            <h2>{item.title}</h2>
            <p>{item.description || "No description"}</p>
            <dl>
              <div><dt>Starts</dt><dd>{new Date(item.startDate).toLocaleString()}</dd></div>
              <div><dt>Venue</dt><dd>{item.venue || "TBA"}</dd></div>
            </dl>
            <span className={`status ${item.status}`}>{item.status}</span>
            <Link className="detail-link" to={`/clubs/${clubId}/events/${item._id}`}>View details</Link>
          </article>
        ))}
        {!events.length && <p className="empty">No events found for this club.</p>}
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
      </section>
    </main>
  );
}
