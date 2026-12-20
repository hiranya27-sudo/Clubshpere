import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import "./ClubsPage.css";

export default function ClubsPage() {
  const { user, logout } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [clubSummaries, setClubSummaries] = useState({});
  const [search, setSearch] = useState("");
  const [sportFilter, setSportFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("default");
  const [form, setForm] = useState({ name: "", sport: "", description: "" });
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [success, setSuccess] = useState("");

  const loadClubs = async () => {
    try {
      const { data } = await api.get("/clubs");
      setClubs(data.data);
      const summaries = await Promise.all(data.data.map(async (club) => {
        const [statsResult, equipmentResult] = await Promise.all([
          api.get(`/clubs/${club._id}/membership-applications/stats`).catch(() => null),
          api.get(`/clubs/${club._id}/equipment/stats`).catch(() => null),
        ]);
        return {
          clubId: club._id,
          stats: statsResult?.data.data,
          equipment: equipmentResult?.data.data,
        };
      }));
      setClubSummaries(Object.fromEntries(summaries.map((summary) => [summary.clubId, summary])));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load clubs");
    }
  };

  useEffect(() => {
    let active = true;
    api.get("/clubs")
      .then(async ({ data }) => {
        if (!active) return;
        setClubs(data.data);
        const summaries = await Promise.all(data.data.map(async (club) => {
          const [statsResult, equipmentResult] = await Promise.all([
            api.get(`/clubs/${club._id}/membership-applications/stats`).catch(() => null),
            api.get(`/clubs/${club._id}/equipment/stats`).catch(() => null),
          ]);
          return {
            clubId: club._id,
            stats: statsResult?.data.data,
            equipment: equipmentResult?.data.data,
          };
        }));
        if (active) setClubSummaries(Object.fromEntries(summaries.map((summary) => [summary.clubId, summary])));
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load clubs");
      });
    return () => {
      active = false;
    };
  }, []);

  
const createClub = async (event) => {
  event.preventDefault();

  if (isCreating) return;

  setError("");
  setSuccess("");

  const cleanForm = {
    name: form.name.trim(),
    sport: form.sport.trim(),
    description: form.description.trim(),
  };

  if (!cleanForm.name || !cleanForm.sport) {
    setError("Please enter a valid club name and sport.");
    return;
  }

  setIsCreating(true);

  try {
    await api.post("/clubs", cleanForm);

    setForm({
      name: "",
      sport: "",
      description: "",
    });

    setSuccess("Club created successfully!");
    await loadClubs();
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to create club"
    );
  } finally {
    setIsCreating(false);
  }
};


  const sportEmoji = {
    badminton: "🏸",
    cricket: "🏏",
    football: "⚽",
    rugby: "🏉",
    karate: "🥋",
    taekwondo: "🥋",
    tennis: "🎾",
    volleyball: "🏐",
  };
  const sports = [...new Set(clubs.map((club) => club.sport).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
  const filteredClubs = clubs.filter((club) => {
  const searchText = search.trim().toLowerCase();

  return (
    (!sportFilter || club.sport === sportFilter) &&
    (!searchText ||
      `${club.name} ${club.sport} ${club.description || ""}`
        .toLowerCase()
        .includes(searchText))
  );
});

if (sortOrder === "az") {
  filteredClubs.sort((a, b) => a.name.localeCompare(b.name));
}

if (sortOrder === "za") {
  filteredClubs.sort((a, b) => b.name.localeCompare(a.name));
}

const resetFilters = () => {
  setSearch("");
  setSportFilter("");
  setSortOrder("default");
};
  return (
    <main className="page clubs-page">
      <header>
        <div><strong>ClubSphere</strong><span>{user?.name}</span></div>
        <button className="secondary" onClick={logout}>Logout</button>
      </header>
      <section className="grid">
        <div className="card clubs-main-card">
          <div className="page-header">
            <div>
              <p className="eyebrow">Club directory</p>
              <h2>Your clubs</h2>
            </div>
            {user?.isMainAdmin && (
              <Link className="link-button" to="/admin/membership-applications">
                Review all membership applications
              </Link>
            )}
          </div>
          {clubs.length > 0 && (
  <>
    <div className="club-directory-tools club-filter-tools">
      <label>
        Search clubs
        <input
          type="search"
          placeholder="Search name or sport"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </label>

      <label>
        Sport
        <select
          value={sportFilter}
          onChange={(event) =>
            setSportFilter(event.target.value)
          }
        >
          <option value="">All sports</option>

          {sports.map((sport) => (
            <option key={sport} value={sport}>
              {sport}
            </option>
          ))}
        </select>
      </label>

      <label>
        Sort by
        <select
          value={sortOrder}
          onChange={(event) =>
            setSortOrder(event.target.value)
          }
        >
          <option value="default">Default</option>
          <option value="az">Name (A-Z)</option>
          <option value="za">Name (Z-A)</option>
        </select>
      </label>
    </div>

    <div className="club-filter-results">
      <span role="status">
        Showing {filteredClubs.length} of {clubs.length} clubs
      </span>

      <button
        type="button"
        className="club-reset-filters"
        onClick={resetFilters}
        disabled={
          !search &&
          !sportFilter &&
          sortOrder === "default"
        }
      >
        Reset filters
      </button>
    </div>
  </>
)}
          {clubs.length === 0 ? (
            <div className="club-directory-empty">
              <strong>You have not joined or created a club yet</strong>
              <p>Use the create-club form to set up the first sports club.</p>
            </div>
          ) : filteredClubs.length === 0 ? (
            <div className="club-directory-empty">
              <strong>No matching clubs</strong>
              <p>Try another search or sport filter.</p>
            </div>
          ) : (
            <div className="club-card-grid">
              {filteredClubs.map((club) => {
                const summary = clubSummaries[club._id];
                const activeMembers = summary?.stats?.memberships?.active ?? 0;
                const pendingApplications = summary?.stats?.applications?.pending ?? 0;
                const equipmentItems = summary?.equipment?.itemCount ?? 0;
                const sportKey = club.sport?.trim().toLowerCase();
                return (
                  <article className="club-card" key={club._id}>
                    <div className="club-card-header">
                      <div className="sport-avatar" aria-hidden="true">
                        {sportEmoji[sportKey] || "🏅"}
                      </div>
                      <div className="club-card-title">
                        <h3>{club.name}</h3>
                        <span>{club.sport}</span>
                      </div>
                      <span className="club-role-badge">{club.membershipRole || "Member"}</span>
                    </div>
                    {club.description && <p className="club-description">{club.description}</p>}
                    <div className="club-summary">
                      <div><strong>{activeMembers}</strong><span>Members</span></div>
                      <div><strong>{equipmentItems}</strong><span>Equipment</span></div>
                      <div><strong>{pendingApplications}</strong><span>Pending</span></div>
                    </div>
                    <div className="club-action-grid">
                      <Link className="link-button" to={`/clubs/${club._id}`}>Dashboard</Link>
                      <Link className="link-button" to={`/clubs/${club._id}/profile`}>Profiles</Link>
                      <Link className="link-button" to={`/clubs/${club._id}/training`}>Training</Link>
                      <Link className="link-button" to={`/clubs/${club._id}/coaches`}>Coaches</Link>
                      <Link className="link-button" to={`/clubs/${club._id}/events`}>Events</Link>
                      <Link className="link-button" to={`/clubs/${club._id}/announcements`}>Announcements</Link>
                    </div>
                    {club.membershipRole === "Club Admin" && (
                      <Link className="club-admin-link" to={`/clubs/${club._id}/membership-applications`}>
                        Manage membership applications
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
        <div className="card">
          <h2>Create club</h2>
          
<form onSubmit={createClub} aria-busy={isCreating}>
  <label>
    Club name
    <input
      required
      disabled={isCreating}
      placeholder="e.g. University Badminton Club"
      value={form.name}
      onChange={(e) =>
        setForm({ ...form, name: e.target.value })
      }
    />
  </label>

  <label>
    Sport
    <input
      required
      disabled={isCreating}
      placeholder="e.g. Badminton"
      value={form.sport}
      onChange={(e) =>
        setForm({ ...form, sport: e.target.value })
      }
    />
  </label>

  <label>
    Description (optional)
    <textarea
      disabled={isCreating}
      placeholder="Describe your sports club..."
      value={form.description}
      onChange={(e) =>
        setForm({ ...form, description: e.target.value })
      }
    />
  </label>

  {error && (
    <p className="error" role="alert">
      {error}
    </p>
  )}

  {success && (
    <p className="club-success-message" role="status">
      {success}
    </p>
  )}

  <button type="submit" disabled={isCreating}>
    {isCreating ? "Creating club..." : "Create club"}
  </button>
</form>

        </div>
      </section>
    </main>
  );
}
