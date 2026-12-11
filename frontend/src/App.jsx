import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import StudentLayout from './components/StudentLayout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import JourneyPage from './pages/JourneyPage';
import TargetCompaniesPage from './pages/TargetCompaniesPage';
import RoundHubPage from './pages/RoundHubPage';
import ProgressAnalyticsPage from './pages/ProgressAnalyticsPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import AptitudeTestPage from './pages/AptitudeTestPage';
import TechnicalTestPage from './pages/TechnicalTestPage';
import VoiceInterviewPage from './pages/VoiceInterviewPage';
import ResultsPage from './pages/ResultsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import AdminDashboard from './pages/AdminDashboard';

function PublicShell() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function ResultsRouteWrapper() {
  const { isStudent } = useAuth();
  if (isStudent) {
    return (
      <StudentLayout>
        <ResultsPage />
      </StudentLayout>
    );
  }
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <ResultsPage />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Admin Top-Bar Shell */}
          <Route element={<PublicShell />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Student SaaS Sidebar Shell */}
          <Route
            element={
              <ProtectedRoute allowedRole="student">
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/journey" element={<JourneyPage />} />
            <Route path="/student/aptitude" element={<RoundHubPage roundKey="aptitude" />} />
            <Route path="/student/technical" element={<RoundHubPage roundKey="technical" />} />
            <Route path="/student/interviews" element={<RoundHubPage roundKey="interview" />} />
            <Route path="/student/companies" element={<TargetCompaniesPage />} />
            <Route path="/student/analytics" element={<ProgressAnalyticsPage />} />
            <Route path="/student/profile" element={<ProfileSettingsPage />} />

            {/* Existing Drive Assessment & Interview Flows */}
            <Route path="/drive/:driveId/aptitude" element={<AptitudeTestPage />} />
            <Route path="/drive/:driveId/technical" element={<TechnicalTestPage />} />
            <Route path="/drive/:driveId/interview" element={<VoiceInterviewPage />} />
          </Route>

          {/* Drive Results Route supporting both Student (sidebar) and Admin (top bar) */}
          <Route
            path="/drive/:driveId/results"
            element={
              <ProtectedRoute>
                <ResultsRouteWrapper />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
