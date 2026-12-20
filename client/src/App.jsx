import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import AuthPage from "./pages/AuthPage";
import ClubsPage from "./pages/ClubsPage";
import ProfilePage from "./pages/ProfilePage";
import AnnouncementsPage from "./pages/AnnouncementsPage";
import EventsPage from "./pages/EventsPage";
import EventDetailPage from "./pages/EventDetailPage";
import MemberDashboardPage from "./pages/MemberDashboardPage";
import TrainingDashboardPage from "./pages/TrainingDashboardPage";
import MembershipApplicationsPage from "./pages/MembershipApplicationsPage";
import CoachesPage from "./pages/CoachesPage";

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <main className="page">Loading...</main>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route path="/clubs" element={<ClubsPage />} />
      <Route
        path="/admin/membership-applications"
        element={user?.isMainAdmin ? <MembershipApplicationsPage /> : <Navigate to="/clubs" replace />}
      />
      <Route path="/clubs/:clubId" element={<MemberDashboardPage />} />
      <Route path="/clubs/:clubId/membership-applications" element={<MembershipApplicationsPage />} />
      <Route path="/clubs/:clubId/profile" element={<ProfilePage />} />
      <Route path="/clubs/:clubId/coaches" element={<CoachesPage />} />
      <Route path="/clubs/:clubId/announcements" element={<AnnouncementsPage />} />
      <Route path="/clubs/:clubId/events" element={<EventsPage />} />
      <Route path="/clubs/:clubId/events/:eventId" element={<EventDetailPage />} />
      <Route path="/clubs/:clubId/training" element={<TrainingDashboardPage />} />
      <Route path="/clubs/:clubId/membership" element={<MemberDashboardPage />} />
      <Route path="*" element={<Navigate to="/clubs" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/" element={<AuthPage />} />
      <Route path="*" element={<ProtectedRoutes />} />
    </Routes>
  );
}
