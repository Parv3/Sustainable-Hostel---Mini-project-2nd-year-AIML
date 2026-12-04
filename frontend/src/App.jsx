import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import StudentDashboard from './pages/StudentDashboard';

const ProtectedRoute = ({ children, roleRequired }) => {
  const { user, loading, logout } = useContext(AuthContext);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  if (roleRequired && user.role !== roleRequired) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-blue-600 font-sans tracking-tight">
          SmartHostel
        </h1>
        <div className="flex items-center space-x-4">
          <span className="text-sm font-medium text-slate-600 bg-slate-100 px-3 py-1 rounded-full capitalize">
            {user.role}
          </span>
          <span className="text-sm font-medium text-slate-800">{user.email}</span>
          <button
            onClick={() => {
              logout();
              window.location.href = '/';
            }}
            className="text-sm text-red-500 hover:text-red-700 font-bold transition-colors cursor-pointer"
          >
            Logout
          </button>
        </div>
      </nav>
      {children}
    </div>
  );
};

const AppRoutes = () => {
  const { user } = useContext(AuthContext);

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            {user?.role === 'admin' ? <AdminDashboard /> : <StudentDashboard />}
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
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
