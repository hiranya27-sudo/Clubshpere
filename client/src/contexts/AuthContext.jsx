import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("clubsphere_token")));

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
      })
      .catch(() => localStorage.removeItem("clubsphere_token"))
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (payload) => {
    localStorage.setItem("clubsphere_token", payload.token);
    setUser(payload.user);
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
    setUser(null);
    setMemberships([]);
  };

  return (
    <AuthContext.Provider value={{ user, memberships, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
