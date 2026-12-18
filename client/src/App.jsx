import { useEffect, useState } from "react";
import { connectSocket, disconnectSocket, joinClubRoom } from "./sockets/socket";

export default function App() {
  const [status, setStatus] = useState("Disconnected");
  const [roomStatus, setRoomStatus] = useState("");
  const [clubId, setClubId] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("clubsphere_token");
    if (!token) return undefined;

    const socket = connectSocket(token);
    socket.on("connect", () => setStatus("Connected"));
    socket.on("disconnect", () => setStatus("Disconnected"));
    socket.on("error", (error) => setRoomStatus(error.message));

    return () => {
      socket.off();
      disconnectSocket();
    };
  }, []);

  const joinRoom = async (event) => {
    event.preventDefault();
    const result = await joinClubRoom(clubId);
    setRoomStatus(result.ok ? `Joined ${result.room}` : result.message);
  };

  return (
    <main>
      <h1>ClubSphere</h1>
      <p>Socket: {status}</p>
      <form onSubmit={joinRoom}>
        <label htmlFor="club-id">Club ID</label>
        <input id="club-id" value={clubId} onChange={(event) => setClubId(event.target.value)} />
        <button type="submit">Join authorized club room</button>
      </form>
      {roomStatus && <p>{roomStatus}</p>}
    </main>
  );
}
