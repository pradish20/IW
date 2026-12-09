import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { CompanyDashboardPage } from './pages/CompanyDashboardPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { SetupGuidePage } from './pages/SetupGuidePage';
import { SponsorshipsPage } from './pages/SponsorshipsPage';
import { SubmitSponsorshipPage } from './pages/SubmitSponsorshipPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/sponsorships" element={<SponsorshipsPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/signin" element={<AuthPage />} />
            <Route path="/signup" element={<AuthPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/setup-guide" element={<SetupGuidePage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <CompanyDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/submit-sponsorship"
              element={
                <ProtectedRoute>
                  <SubmitSponsorshipPage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
