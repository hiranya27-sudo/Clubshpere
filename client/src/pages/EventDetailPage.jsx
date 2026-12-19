import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { eventApi } from "../services/api";

const emptyFixture = {
  round: "",
  teamA: "",
  teamB: "",
  scheduledAt: "",
  venue: "",
  status: "scheduled",
};

const emptyResult = {
  title: "",
  status: "draft",
  participants: "",
};

export default function EventDetailPage() {
  const { clubId, eventId } = useParams();
  const [event, setEvent] = useState(null);
  const [results, setResults] = useState([]);
  const [fixture, setFixture] = useState(emptyFixture);
  const [result, setResult] = useState(emptyResult);
  const [message, setMessage] = useState("");

  const load = async () => {
    const [eventData, resultData] = await Promise.all([
      eventApi.get(clubId, eventId),
      eventApi.listResults(clubId, eventId),
    ]);
    setEvent(eventData);
    setResults(resultData);
  };

  useEffect(() => {
    let active = true;
    const fetchEvent = async () => {
      try {
        const [eventData, resultData] = await Promise.all([
          eventApi.get(clubId, eventId),
          eventApi.listResults(clubId, eventId),
        ]);
        if (!active) return;
        setEvent(eventData);
        setResults(resultData);
      } catch (error) {
        if (active) setMessage(error.message);
      }
    };
    fetchEvent();
    return () => {
      active = false;
    };
  }, [clubId, eventId]);

  const register = async () => {
    try {
      await eventApi.register(clubId, eventId);
      setMessage("Registration confirmed.");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const cancel = async () => {
    try {
      await eventApi.cancel(clubId, eventId);
      setMessage("Registration cancelled.");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const addFixture = async (submitEvent) => {
    submitEvent.preventDefault();
    try {
      await eventApi.addFixture(clubId, eventId, fixture);
      setFixture(emptyFixture);
      await load();
      setMessage("Fixture added.");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const submitResult = async (submitEvent) => {
    submitEvent.preventDefault();
    try {
      const participants = result.participants
        .split("\n")
        .map((participantName, index) => ({
          participantName: participantName.trim(),
          position: index + 1,
        }))
        .filter((participant) => participant.participantName);
      await eventApi.recordResult(clubId, eventId, {
        title: result.title,
        status: result.status,
        participants,
      });
      setResult(emptyResult);
      await load();
      setMessage("Competition result recorded.");
    } catch (error) {
      setMessage(error.message);
    }
  };

  if (!event) return <main>{message || "Loading event..."}</main>;

  return (
    <main>
      <Link to="/">← All events</Link>
      <header className="page-header">
        <div>
          <p className="eyebrow">{event.category}</p>
          <h1>{event.title}</h1>
        </div>
        <div className="actions">
          <button onClick={register}>Register</button>
          <button className="secondary" onClick={cancel}>Cancel registration</button>
        </div>
      </header>
      {message && <div className="error">{message}</div>}

      <section className="detail-grid">
        <article className="card detail-card">
          <h2>Schedule</h2>
          <p>{event.description || "No description"}</p>
          <dl>
            <div><dt>Starts</dt><dd>{new Date(event.startDate).toLocaleString()}</dd></div>
            <div><dt>Ends</dt><dd>{new Date(event.endDate).toLocaleString()}</dd></div>
            <div><dt>Venue</dt><dd>{event.venue || "TBA"}</dd></div>
          </dl>
        </article>

        <article className="card detail-card">
          <h2>Add fixture</h2>
          <form className="stack" onSubmit={addFixture}>
            <input required placeholder="Round" value={fixture.round}
              onChange={(e) => setFixture({ ...fixture, round: e.target.value })} />
            <input required placeholder="Team A" value={fixture.teamA}
              onChange={(e) => setFixture({ ...fixture, teamA: e.target.value })} />
            <input required placeholder="Team B" value={fixture.teamB}
              onChange={(e) => setFixture({ ...fixture, teamB: e.target.value })} />
            <input required type="datetime-local" value={fixture.scheduledAt}
              onChange={(e) => setFixture({ ...fixture, scheduledAt: e.target.value })} />
            <input placeholder="Venue" value={fixture.venue}
              onChange={(e) => setFixture({ ...fixture, venue: e.target.value })} />
            <button type="submit">Add fixture</button>
          </form>
        </article>
      </section>

      <section className="card detail-card">
        <h2>Fixtures</h2>
        {event.fixtures?.length ? event.fixtures.map((item) => (
          <div className="fixture" key={item._id}>
            <strong>{item.teamA} vs {item.teamB}</strong>
            <span>{item.round || "Fixture"}</span>
            <span>{new Date(item.scheduledAt).toLocaleString()}</span>
            <span>{item.status}</span>
          </div>
        )) : <p>No fixtures scheduled.</p>}
      </section>

      <section className="detail-grid">
        <article className="card detail-card">
          <h2>Record competition result</h2>
          <form className="stack" onSubmit={submitResult}>
            <input required placeholder="Result title" value={result.title}
              onChange={(e) => setResult({ ...result, title: e.target.value })} />
            <select value={result.status}
              onChange={(e) => setResult({ ...result, status: e.target.value })}>
              <option value="draft">Draft</option>
              <option value="final">Final</option>
            </select>
            <textarea placeholder="Participants, one per line"
              value={result.participants}
              onChange={(e) => setResult({ ...result, participants: e.target.value })} />
            <button type="submit">Record result</button>
          </form>
        </article>
        <article className="card detail-card">
          <h2>Competition results</h2>
          {results.map((item) => (
            <div className="fixture" key={item._id}>
              <strong>{item.title}</strong>
              <span>{item.status}</span>
              <span>{item.participants.map((participant) => `${participant.position}. ${participant.participantName}`).join(", ")}</span>
            </div>
          ))}
          {!results.length && <p>No results recorded.</p>}
        </article>
      </section>
    </main>
  );
}
