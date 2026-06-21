import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Home from '../pages/catalog/Home';
import BookDetail from '../pages/catalog/BookDetail';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import Cart from '../pages/cart/Cart';
import Checkout from '../pages/cart/Checkout';
import Profile from '../pages/profile/Profile';
import OrderHistory from '../pages/orders/OrderHistory';
import OrderDetail from '../pages/orders/OrderDetail';
import Dashboard from '../pages/admin/Dashboard';
import AdminOrders from '../pages/admin/AdminOrders';
import AdminCatalog from '../pages/admin/AdminCatalog';
import AdminUsers from '../pages/admin/AdminUsers';
import Layout from '../components/Layout';

// Guard component for logged-in customers
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50 dark:bg-gray-950">
        <div className="spinner"></div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Guard component for Admin-only routes
const AdminRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50 dark:bg-gray-950">
        <div className="spinner"></div>
      </div>
    );
  }

  return isAuthenticated && isAdmin ? children : <Navigate to="/" replace />;
};

const AppRouter = () => {
  return (
    <Routes>
      {/* Public Pages wrapped in Layout */}
      <Route path="/" element={<Layout><Home /></Layout>} />
      <Route path="/books/:id" element={<Layout><BookDetail /></Layout>} />
      <Route path="/cart" element={<Layout><Cart /></Layout>} />
      
      {/* Auth Pages (No layout wrapper) */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected Customer Pages wrapped in Layout */}
      <Route
        path="/checkout"
        element={
          <ProtectedRoute>
            <Layout>
              <Checkout />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <Profile />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <Layout>
              <OrderHistory />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <ProtectedRoute>
            <Layout>
              <OrderDetail />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Protected Admin Pages wrapped in Layout */}
      <Route
        path="/admin/catalog"
        element={
          <AdminRoute>
            <Layout>
              <AdminCatalog />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <AdminRoute>
            <Layout>
              <AdminOrders />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <AdminRoute>
            <Layout>
              <AdminUsers />
            </Layout>
          </AdminRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </AdminRoute>
        }
      />

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRouter;
