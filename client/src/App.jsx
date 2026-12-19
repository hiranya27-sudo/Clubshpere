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
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="*" element={<ProtectedRoutes />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
