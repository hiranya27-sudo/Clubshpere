import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { eventApi } from "../services/api";

const emptyEvent = {
  title: "",
  description: "",
  category: "Other",
  startAt: "",
  endAt: "",
  location: "",
  capacity: "",
  status: "scheduled",
};

export default function EventsPage() {
  const { clubId } = useParams();
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "", status: "" });
  const [form, setForm] = useState(emptyEvent);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadEvents = async () => {
    try {
      const result = await eventApi.list(clubId, filters);
      setEvents(result.events);
      setError("");
    } catch (loadError) {
      setError(loadError.response?.data?.message || loadError.message);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchEvents = async () => {
      try {
        const result = await eventApi.list(clubId, filters);
        if (!active) return;
        setEvents(result.events);
        setError("");
      } catch (loadError) {
        if (active) setError(loadError.response?.data?.message || loadError.message);
      }
    };
    fetchEvents();
    return () => {
      active = false;
    };
  }, [clubId, filters]);

  const submitEvent = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (new Date(form.endAt) < new Date(form.startAt)) {
      setError("End date must be after the start date");
      return;
    }
    try {
      await eventApi.create(clubId, {
        ...form,
        capacity: form.capacity ? Number(form.capacity) : undefined,
      });
      setForm(emptyEvent);
      setShowForm(false);
      await loadEvents();
      setMessage("Event created");
    } catch (submitError) {
      setError(submitError.response?.data?.message || submitError.message);
    }
  };

  const checkIn = async (eventId) => {
    setError("");
    setMessage("");
    try {
      await eventApi.checkIn(clubId, eventId);
      setMessage("Checked in successfully");
    } catch (checkInError) {
      setError(checkInError.response?.data?.message || checkInError.message);
    }
  };

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Club events</p>
          <h1>Events & tournaments</h1>
        </div>
        <div className="actions">
          <Link className="link-button" to="/clubs">Back to clubs</Link>
          <button onClick={() => setShowForm((value) => !value)}>
            {showForm ? "Cancel" : "Create event"}
          </button>
        </div>
      </header>

      {error && <p className="error">{error}</p>}
      {message && <p>{message}</p>}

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
          <option value="scheduled">Scheduled</option>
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
          <input required type="datetime-local" value={form.startAt}
            onChange={(event) => setForm({ ...form, startAt: event.target.value })} />
          <input required type="datetime-local" value={form.endAt}
            onChange={(event) => setForm({ ...form, endAt: event.target.value })} />
          <select value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}>
            <option>Football</option><option>Basketball</option><option>Cricket</option>
            <option>Athletics</option><option>Other</option>
          </select>
          <input placeholder="Location" value={form.location}
            onChange={(event) => setForm({ ...form, location: event.target.value })} />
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
              <div><dt>Starts</dt><dd>{new Date(item.startAt || item.startDate).toLocaleString()}</dd></div>
              <div><dt>Location</dt><dd>{item.location || item.venue || "TBA"}</dd></div>
            </dl>
            <span className={`status ${item.status}`}>{item.status}</span>
            <div className="actions">
              <Link className="detail-link" to={`/clubs/${clubId}/events/${item._id}`}>View details</Link>
              <button type="button" className="secondary" onClick={() => checkIn(item._id)}>Check in</button>
            </div>
          </article>
        ))}
        {!events.length && <p className="empty">No events found for this club.</p>}
      </section>
    </main>
  );
}
