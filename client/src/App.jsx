import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import EventsPage from "./pages/EventsPage";
import EventDetailPage from "./pages/EventDetailPage";

export default function App() {
  const [clubId, setClubId] = useState(localStorage.getItem("clubsphere_club") || "");

  useEffect(() => {
    localStorage.setItem("clubsphere_club", clubId);
  }, [clubId]);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <nav>
        <strong>ClubSphere</strong>
        <label>
          Active club
          <input
            value={clubId}
            onChange={(event) => setClubId(event.target.value)}
            placeholder="Club ID"
          />
        </label>
        </nav>
        {clubId ? (
          <Routes>
            <Route path="/" element={<EventsPage clubId={clubId} />} />
            <Route path="/clubs/:clubId/events/:eventId" element={<EventDetailPage clubId={clubId} />} />
          </Routes>
        ) : (
          <main className="empty"><h1>Select a club</h1><p>Enter a club ID from the navigation bar to manage events.</p></main>
        )}
      </div>
    </BrowserRouter>
  );
}
