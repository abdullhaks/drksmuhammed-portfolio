import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { message } from 'antd';
import api from './lib/api';

// Public pages
import PortfolioLanding from './pages/PortfolioLanding';
import BlogListing from './pages/BlogListing';
import BlogDetail from './pages/BlogDetail';

// Admin auth store & components
import useAuthStore from './admin/store/useAuthStore';
import ProtectedRoute from './admin/components/ProtectedRoute';
import AdminLayout from './admin/components/AdminLayout';

// Admin pages
import Login from './admin/pages/Login';
import Dashboard from './admin/pages/Dashboard';
import BlogList from './admin/pages/BlogList';
import BlogEditor from './admin/pages/BlogEditor';
import HeroImage from './admin/pages/HeroImage';
import ChangePassword from './admin/pages/ChangePassword';

// Root redirect handler for `/admin`
const AdminRedirect = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? (
    <Navigate to="/admin/dashboard" replace />
  ) : (
    <Navigate to="/admin/login" replace />
  );
};

// Redirect to dashboard if already logged in when visiting `/admin/login`
const LoginRedirect = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? (
    <Navigate to="/admin/dashboard" replace />
  ) : (
    <Login />
  );
};

const App = () => {
  const checkAuth = useAuthStore((state) => state.checkAuth);

  useEffect(() => {
    // Silently refresh token on app load if we have cookies
    checkAuth();

    // Check backend health on load
    api.get('/')
      .then(() => {
        message.success('Hello');
      })
      .catch(() => {
        // Backend not reachable — fail silently
      });
  }, [checkAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Portfolio routes */}
        <Route path="/" element={<PortfolioLanding />} />
        <Route path="/blog" element={<BlogListing />} />
        <Route path="/blog/:slug" element={<BlogDetail />} />

        {/* Admin login */}
        <Route path="/admin/login" element={<LoginRedirect />} />

        {/* Admin root redirect */}
        <Route path="/admin" element={<AdminRedirect />} />

        {/* Protected Admin dashboard routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="blogs" element={<BlogList />} />
          <Route path="blogs/new" element={<BlogEditor />} />
          <Route path="blogs/edit/:id" element={<BlogEditor />} />
          <Route path="hero-image" element={<HeroImage />} />
          <Route path="change-password" element={<ChangePassword />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;