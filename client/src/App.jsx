<<<<<<< HEAD
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import AuthPage from "./pages/AuthPage";
import ClubsPage from "./pages/ClubsPage";
import ProfilePage from "./pages/ProfilePage";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import EventsPage from "./pages/EventsPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="page">Loading...</main>;
  return user ? children : <Navigate to="/" replace />;
=======
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import AuthPage from "./pages/AuthPage";
import ClubsPage from "./pages/ClubsPage";
import ProfilePage from "./pages/ProfilePage";
import MemberDashboardPage from "./pages/MemberDashboardPage";
import TrainingDashboardPage from "./pages/TrainingDashboardPage";

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <main>Loading...</main>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route path="/clubs" element={<ClubsPage />} />
      <Route path="/clubs/:clubId" element={<MemberDashboardPage />} />
      <Route path="/clubs/:clubId/profile" element={<ProfilePage />} />
      <Route path="/clubs/:clubId/training" element={<TrainingDashboardPage />} />
      <Route path="/clubs/:clubId/membership" element={<MemberDashboardPage />} />
      <Route path="*" element={<Navigate to="/clubs" replace />} />
    </Routes>
  );
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
}

export default function App() {
  return (
<<<<<<< HEAD
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/clubs" element={<ProtectedRoute><ClubsPage /></ProtectedRoute>} />
      <Route path="/clubs/:clubId/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/clubs/:clubId/announcements" element={<ProtectedRoute><AnnouncementsPage /></ProtectedRoute>} />
      <Route path="/clubs/:clubId/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
=======
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="*" element={<ProtectedRoutes />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
>>>>>>> 28c753a779cf90b38713c3add6932108d53c9c6b
  );
}
