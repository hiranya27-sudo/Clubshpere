import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

export default function TrainingEquipmentPage() {
  const { clubId } = useParams();
  const [sessions, setSessions] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [sessionForm, setSessionForm] = useState({ title: "", location: "", startAt: "", endAt: "" });
  const [equipmentForm, setEquipmentForm] = useState({ name: "", category: "General", totalQuantity: 1 });
  const [allocationForm, setAllocationForm] = useState({ equipmentId: "", userId: "", quantity: 1 });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    try {
      const [sessionsResponse, equipmentResponse] = await Promise.all([
        api.get(`/clubs/${clubId}/training-sessions`),
        api.get(`/clubs/${clubId}/equipment`),
      ]);
      setError("");
      setSessions(sessionsResponse.data.data);
      setEquipment(equipmentResponse.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load training or equipment data");
    }
  };

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [sessionsResponse, equipmentResponse] = await Promise.all([
          api.get(`/clubs/${clubId}/training-sessions`),
          api.get(`/clubs/${clubId}/equipment`),
        ]);
        if (!active) return;
        setError("");
        setSessions(sessionsResponse.data.data);
        setEquipment(equipmentResponse.data.data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Unable to load training or equipment data");
        }
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [clubId]);

  const createSession = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      const { data } = await api.post(`/clubs/${clubId}/training-sessions`, sessionForm);
      setSessions((current) => [...current, data.data].sort((a, b) => new Date(a.startAt) - new Date(b.startAt)));
      setSessionForm({ title: "", location: "", startAt: "", endAt: "" });
      setMessage("Training session created");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create training session");
    }
  };

  const checkIn = async (sessionId) => {
    setError("");
    setMessage("");
    try {
      await api.post(`/clubs/${clubId}/attendance/qr`, { sessionId });
      setMessage("QR check-in recorded");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to check in");
    }
  };

  const createEquipment = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      const { data } = await api.post(`/clubs/${clubId}/equipment`, equipmentForm);
      setEquipment((current) => [...current, data.data].sort((a, b) => a.name.localeCompare(b.name)));
      setEquipmentForm({ name: "", category: "General", totalQuantity: 1 });
      setMessage("Equipment item created");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create equipment");
    }
  };

  const allocateEquipment = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.post(`/clubs/${clubId}/equipment/allocate`, allocationForm);
      await load();
      setAllocationForm({ equipmentId: "", userId: "", quantity: 1 });
      setMessage("Equipment allocated");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to allocate equipment");
    }
  };

  return (
    <main className="page">
      <header>
        <div><strong>Training and equipment</strong><span>Session check-in and stock management</span></div>
        <Link className="link-button" to="/clubs">Back to clubs</Link>
      </header>
      {error && <p className="error">{error}</p>}
      {message && <p>{message}</p>}
      <section className="grid">
        <div className="card">
          <h2>Training sessions</h2>
          {sessions.length === 0 ? <p>No sessions yet.</p> : (
            <ul>{sessions.map((session) => (
              <li key={session._id}>
                <div>
                  <strong>{session.title}</strong>
                  <span>{new Date(session.startAt).toLocaleString()}</span>
                  {session.location && <span>{session.location}</span>}
                </div>
                <button type="button" className="secondary" onClick={() => checkIn(session._id)}>QR check-in</button>
              </li>
            ))}</ul>
          )}
          <h3>Create session</h3>
          <form onSubmit={createSession}>
            <label>Title<input required value={sessionForm.title} onChange={(e) => setSessionForm({ ...sessionForm, title: e.target.value })} /></label>
            <label>Location<input value={sessionForm.location} onChange={(e) => setSessionForm({ ...sessionForm, location: e.target.value })} /></label>
            <label>Starts<input required type="datetime-local" value={sessionForm.startAt} onChange={(e) => setSessionForm({ ...sessionForm, startAt: e.target.value })} /></label>
            <label>Ends<input required type="datetime-local" value={sessionForm.endAt} onChange={(e) => setSessionForm({ ...sessionForm, endAt: e.target.value })} /></label>
            <button type="submit">Create session</button>
          </form>
        </div>
        <div className="card">
          <h2>Equipment inventory</h2>
          {equipment.length === 0 ? <p>No equipment yet.</p> : (
            <ul>{equipment.map((item) => (
              <li key={item._id}>
                <div><strong>{item.name}</strong><span>{item.category}</span><span>{item.availableQuantity} of {item.totalQuantity} available</span></div>
              </li>
            ))}</ul>
          )}
          <h3>Add equipment</h3>
          <form onSubmit={createEquipment}>
            <label>Name<input required value={equipmentForm.name} onChange={(e) => setEquipmentForm({ ...equipmentForm, name: e.target.value })} /></label>
            <label>Category<input value={equipmentForm.category} onChange={(e) => setEquipmentForm({ ...equipmentForm, category: e.target.value })} /></label>
            <label>Total quantity<input required type="number" min="0" value={equipmentForm.totalQuantity} onChange={(e) => setEquipmentForm({ ...equipmentForm, totalQuantity: Number(e.target.value) })} /></label>
            <button type="submit">Add equipment</button>
          </form>
          <h3>Allocate equipment</h3>
          <form onSubmit={allocateEquipment}>
            <label>Equipment
              <select required value={allocationForm.equipmentId} onChange={(e) => setAllocationForm({ ...allocationForm, equipmentId: e.target.value })}>
                <option value="">Select equipment</option>
                {equipment.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
            </label>
            <label>Member user ID<input required value={allocationForm.userId} onChange={(e) => setAllocationForm({ ...allocationForm, userId: e.target.value })} /></label>
            <label>Quantity<input required type="number" min="1" value={allocationForm.quantity} onChange={(e) => setAllocationForm({ ...allocationForm, quantity: Number(e.target.value) })} /></label>
            <button type="submit">Allocate</button>
          </form>
        </div>
      </section>
    </main>
  );
}
