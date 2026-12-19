<<<<<<< HEAD
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("clubsphere_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
=======
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const request = async (path, options = {}) => {
  const token = localStorage.getItem("clubsphere_token");
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Request failed");
  return body;
};

export const eventApi = {
  list: (clubId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/clubs/${clubId}/events${query ? `?${query}` : ""}`).then((body) => ({
      events: body.data || [],
      pagination: body.pagination,
    }));
  },
  create: (clubId, data) => request(`/clubs/${clubId}/events`, {
    method: "POST",
    body: JSON.stringify(data),
  }),
  get: (clubId, eventId) => request(`/clubs/${clubId}/events/${eventId}`).then((body) => body.data || body),
  update: (clubId, eventId, data) => request(`/clubs/${clubId}/events/${eventId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }),
  register: (clubId, eventId) => request(`/clubs/${clubId}/events/${eventId}/register`, {
    method: "POST",
  }),
  cancel: (clubId, eventId) => request(`/clubs/${clubId}/events/${eventId}/register`, {
    method: "DELETE",
  }),
  fixtures: (clubId, eventId) => request(`/clubs/${clubId}/events/${eventId}`),
  addFixture: (clubId, eventId, data) => request(`/clubs/${clubId}/events/${eventId}/fixtures`, {
    method: "POST",
    body: JSON.stringify(data),
  }),
  updateFixture: (clubId, eventId, fixtureId, data) => request(
    `/clubs/${clubId}/events/${eventId}/fixtures/${fixtureId}`,
    { method: "PATCH", body: JSON.stringify(data) },
  ),
  listResults: (clubId, eventId) => request(`/clubs/${clubId}/events/${eventId}/results`),
  recordResult: (clubId, eventId, data) => request(`/clubs/${clubId}/events/${eventId}/results`, {
    method: "POST",
    body: JSON.stringify(data),
  }),
};

const api = {
  get: (path) => request(path),
  post: (path, data) => request(path, { method: "POST", body: JSON.stringify(data) }),
  patch: (path, data) => request(path, { method: "PATCH", body: JSON.stringify(data) }),
  put: (path, data) => request(path, { method: "PUT", body: JSON.stringify(data) }),
  delete: (path, data) => request(path, {
    method: "DELETE",
    ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
  }),
};
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b

export default api;
