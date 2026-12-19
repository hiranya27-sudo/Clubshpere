import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("clubsphere_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const eventApi = {
  list: async (clubId, params = {}) => {
    const { data } = await api.get(`/clubs/${clubId}/events`, { params });
    return { events: data.data || [], pagination: data.pagination };
  },
  create: (clubId, data) => api.post(`/clubs/${clubId}/events`, data),
  get: async (clubId, eventId) => {
    const { data } = await api.get(`/clubs/${clubId}/events/${eventId}`);
    return data.data || data;
  },
  update: (clubId, eventId, data) => api.put(`/clubs/${clubId}/events/${eventId}`, data),
  register: (clubId, eventId) => api.post(`/clubs/${clubId}/events/${eventId}/register`),
  cancel: (clubId, eventId) => api.delete(`/clubs/${clubId}/events/${eventId}/register`),
  fixtures: (clubId, eventId) => eventApi.get(clubId, eventId),
  addFixture: (clubId, eventId, data) => api.post(`/clubs/${clubId}/events/${eventId}/fixtures`, data),
  updateFixture: (clubId, eventId, fixtureId, data) =>
    api.patch(`/clubs/${clubId}/events/${eventId}/fixtures/${fixtureId}`, data),
  listResults: async (clubId, eventId) => {
    const { data } = await api.get(`/clubs/${clubId}/events/${eventId}/results`);
    return data;
  },
  recordResult: (clubId, eventId, data) =>
    api.post(`/clubs/${clubId}/events/${eventId}/results`, data),
  checkIn: (clubId, eventId) => api.post(`/clubs/${clubId}/events/${eventId}/attendance/check-in`),
};

export default api;
