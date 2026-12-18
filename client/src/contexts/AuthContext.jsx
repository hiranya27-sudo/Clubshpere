import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("clubsphere_token")));
  const [activeClubId, setActiveClubId] = useState(() => localStorage.getItem("clubsphere_active_club"));

  const refreshSession = async () => {
    const { data } = await api.get("/auth/me");
    setUser(data.data.user);
    setMemberships(data.data.memberships);
    const validClubIds = data.data.memberships.map((membership) => membership.clubId?._id).filter(Boolean);
    setActiveClubId((current) => {
      const next = current && validClubIds.includes(current) ? current : validClubIds[0] || null;
      if (next) localStorage.setItem("clubsphere_active_club", next);
      else localStorage.removeItem("clubsphere_active_club");
      return next;
    });
  };

  useEffect(() => {
    const token = localStorage.getItem("clubsphere_token");
    if (!token) {
      return;
    }
    api
      .get("/auth/me")
      .then(({ data }) => {
        setUser(data.data.user);
        setMemberships(data.data.memberships);
        const validClubIds = data.data.memberships
          .map((membership) => membership.clubId?._id)
          .filter(Boolean);
        const storedClubId = localStorage.getItem("clubsphere_active_club");
        const nextClubId =
          storedClubId && validClubIds.includes(storedClubId)
            ? storedClubId
            : validClubIds[0] || null;
        setActiveClubId(nextClubId);
        if (nextClubId) localStorage.setItem("clubsphere_active_club", nextClubId);
        else localStorage.removeItem("clubsphere_active_club");
      })
      .catch(() => {
        localStorage.removeItem("clubsphere_token");
        localStorage.removeItem("clubsphere_active_club");
      })
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (payload) => {
    localStorage.setItem("clubsphere_token", payload.token);
    setUser(payload.user);
    api.get("/auth/me").then(({ data }) => {
      setMemberships(data.data.memberships);
      const firstClubId = data.data.memberships[0]?.clubId?._id || null;
      setActiveClubId(firstClubId);
      if (firstClubId) localStorage.setItem("clubsphere_active_club", firstClubId);
      else localStorage.removeItem("clubsphere_active_club");
    });
  };

  const login = async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    saveSession(data.data);
  };

  const register = async (details) => {
    const { data } = await api.post("/auth/register", details);
    saveSession(data.data);
  };

  const logout = () => {
    localStorage.removeItem("clubsphere_token");
    localStorage.removeItem("clubsphere_active_club");
    setUser(null);
    setMemberships([]);
    setActiveClubId(null);
  };

  const selectClub = (clubId) => {
    const validClub = memberships.some((membership) => membership.clubId?._id === clubId);
    if (!validClub) return;
    setActiveClubId(clubId);
    localStorage.setItem("clubsphere_active_club", clubId);
  };

  const activeMembership = memberships.find((membership) => membership.clubId?._id === activeClubId) || null;
  const activeClub = activeMembership?.clubId || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        memberships,
        activeClubId,
        activeClub,
        activeMembership,
        loading,
        login,
        register,
        logout,
        selectClub,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
