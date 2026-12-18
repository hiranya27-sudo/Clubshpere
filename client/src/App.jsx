import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import AuthPage from "./pages/AuthPage";
import ClubsPage from "./pages/ClubsPage";
import ProfilePage from "./pages/ProfilePage";
import EventsPage from "./pages/EventsPage";
import ClubSwitcher from "./components/ClubSwitcher";
import TrainingEquipmentPage from "./pages/TrainingEquipmentPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="page">Loading...</main>;
  if (!user) return <Navigate to="/" replace />;
  return (
    <>
      <div className="club-switcher-row">
        <ClubSwitcher />
      </div>
      {children}
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/clubs" element={<ProtectedRoute><ClubsPage /></ProtectedRoute>} />
      <Route path="/clubs/:clubId/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/clubs/:clubId/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
      <Route path="/clubs/:clubId/training-equipment" element={<ProtectedRoute><TrainingEquipmentPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
