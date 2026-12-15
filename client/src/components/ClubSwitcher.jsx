import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function ClubSwitcher() {
  const { memberships, activeClubId, selectClub } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (memberships.length === 0) return null;

  const handleChange = (event) => {
    const clubId = event.target.value;
    selectClub(clubId);
    const clubRoute = location.pathname.match(/^\/clubs\/[^/]+/);
    if (clubRoute) {
      navigate(location.pathname.replace(/^\/clubs\/[^/]+/, `/clubs/${clubId}`));
    } else if (location.pathname === "/clubs") {
      navigate(`/clubs/${clubId}/profile`);
    }
  };

  return (
    <label className="club-switcher">
      Active club
      <select value={activeClubId || ""} onChange={handleChange}>
        {memberships.map((membership) => (
          <option key={membership.clubId._id} value={membership.clubId._id}>
            {membership.clubId.name}
          </option>
        ))}
      </select>
    </label>
  );
}
