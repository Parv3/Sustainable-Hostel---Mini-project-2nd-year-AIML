import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { FacilityDataProvider } from './context/FacilityDataContext';
import AppShell from './components/layout/AppShell';
import Login from './pages/Login';

// Admin views
import AdminOverview from './pages/admin/AdminOverview';
import HostelExplorer from './pages/admin/HostelExplorer';
import AdminConsumption from './pages/admin/AdminConsumption';
import AdminAlerts from './pages/admin/AdminAlerts';
import AdminRooms from './pages/admin/AdminRooms';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';

// Student views
import StudentDashboard from './pages/student/StudentDashboard';
import StudentConsumption from './pages/student/StudentConsumption';
import StudentAlerts from './pages/student/StudentAlerts';
import StudentTips from './pages/student/StudentTips';
import StudentProfile from './pages/student/StudentProfile';

// Judge-only technical demonstration screen (hidden from normal user nav)
import TechnicalDemo from './pages/TechnicalDemo';

const ProtectedRoute = ({ children, roleRequired, pageTitle }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#171916] flex items-center justify-center text-xs text-[#A4A69A]">
        Verifying session...
      </div>
    );
  }

  if (!user) return <Navigate to="/" replace />;
  if (roleRequired && user.role !== roleRequired) return <Navigate to="/dashboard" replace />;

  return <AppShell pageTitle={pageTitle}>{children}</AppShell>;
};

const AppRoutes = () => {
  const { user } = useContext(AuthContext);

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />

      {/* Shared role-dispatched entry dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute pageTitle={user?.role === 'admin' ? 'Facility Overview' : 'My Room Dashboard'}>
            {user?.role === 'admin' ? <AdminOverview /> : <StudentDashboard />}
          </ProtectedRoute>
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin/explorer"
        element={
          <ProtectedRoute roleRequired="admin" pageTitle="Hostel Explorer">
            <HostelExplorer />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/consumption"
        element={
          <ProtectedRoute roleRequired="admin" pageTitle="Consumption Analytics">
            <AdminConsumption />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/alerts"
        element={
          <ProtectedRoute roleRequired="admin" pageTitle="Facility Alerts">
            <AdminAlerts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/rooms"
        element={
          <ProtectedRoute roleRequired="admin" pageTitle="Room Directory">
            <AdminRooms />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute roleRequired="admin" pageTitle="Resource Reports">
            <AdminReports />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute roleRequired="admin" pageTitle="Facility Settings">
            <AdminSettings />
          </ProtectedRoute>
        }
      />

      {/* Student routes */}
      <Route
        path="/student/consumption"
        element={
          <ProtectedRoute roleRequired="student" pageTitle="My Consumption">
            <StudentConsumption />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/alerts"
        element={
          <ProtectedRoute roleRequired="student" pageTitle="My Alerts">
            <StudentAlerts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/tips"
        element={
          <ProtectedRoute roleRequired="student" pageTitle="Saving Tips">
            <StudentTips />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/profile"
        element={
          <ProtectedRoute roleRequired="student" pageTitle="My Profile">
            <StudentProfile />
          </ProtectedRoute>
        }
      />

      {/* Judge-facing technical demonstration route (protected admin) */}
      <Route
        path="/presentation/technical"
        element={
          <ProtectedRoute roleRequired="admin" pageTitle="Technical Demonstration">
            <TechnicalDemo />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <FacilityDataProvider>
        <Router>
          <AppRoutes />
        </Router>
      </FacilityDataProvider>
    </AuthProvider>
  );
}

export default App;
