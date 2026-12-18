import { io } from "socket.io-client";

let socket;

export const connectSocket = (token) => {
  if (socket?.connected) return socket;

  socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
    auth: { token },
    transports: ["websocket", "polling"],
  });

  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = undefined;
};

export const joinClubRoom = (clubId) =>
  new Promise((resolve) => {
    if (!socket) {
      resolve({ ok: false, message: "Socket is not connected" });
      return;
    }
    socket.emit("club:join", clubId, resolve);
  });
