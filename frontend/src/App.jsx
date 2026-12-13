import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import ProgressReportPage from './pages/ProgressReportPage';
import PreparationJourneyPage from './pages/PreparationJourneyPage';
import CompaniesPage from './pages/CompaniesPage';
import CompanyDetailPage from './pages/CompanyDetailPage';
import CompanyRoadmapPage from './pages/CompanyRoadmapPage';
import CodingAssessmentPage from './pages/CodingAssessmentPage';
import SkillGapPage from './pages/SkillGapPage';
import PlacementReadinessPage from './pages/PlacementReadinessPage';
import ResumeBuilderPage from './pages/ResumeBuilderPage';
import AchievementsPage from './pages/AchievementsPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import AptitudeTestPage from './pages/AptitudeTestPage';
import TechnicalTestPage from './pages/TechnicalTestPage';
import PlacementRoundsPage from './pages/PlacementRoundsPage';
import MockInterviewPage from './pages/MockInterviewPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* 12 Primary Sidebar Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/progress-report" element={<ProtectedRoute><ProgressReportPage /></ProtectedRoute>} />
          <Route path="/preparation-journey" element={<ProtectedRoute><PreparationJourneyPage /></ProtectedRoute>} />
          <Route path="/companies" element={<ProtectedRoute><CompaniesPage /></ProtectedRoute>} />
          <Route path="/companies/:companyId" element={<ProtectedRoute><CompanyDetailPage /></ProtectedRoute>} />
          <Route path="/company-roadmap" element={<ProtectedRoute><CompanyRoadmapPage /></ProtectedRoute>} />
          <Route path="/skill-gap" element={<ProtectedRoute><SkillGapPage /></ProtectedRoute>} />
          <Route path="/placement-readiness" element={<ProtectedRoute><PlacementReadinessPage /></ProtectedRoute>} />
          <Route path="/resume-builder" element={<ProtectedRoute><ResumeBuilderPage /></ProtectedRoute>} />
          <Route path="/achievements" element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

          {/* Preserved Assessment, Round & AI Interview Modules (accessed from Dashboard Quick Actions & Companies) */}
          <Route path="/rounds" element={<ProtectedRoute><PlacementRoundsPage /></ProtectedRoute>} />
          <Route path="/aptitude" element={<ProtectedRoute><AptitudeTestPage /></ProtectedRoute>} />
          <Route path="/technical" element={<ProtectedRoute><TechnicalTestPage /></ProtectedRoute>} />
          <Route path="/coding" element={<ProtectedRoute><CodingAssessmentPage /></ProtectedRoute>} />
          <Route path="/interview" element={<ProtectedRoute><MockInterviewPage /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
