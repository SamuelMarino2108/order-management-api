import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';

// Root redirector based on authenticated user's role
const RootRedirect: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return isAdmin ? <Navigate to="/admin/dashboard" replace /> : <Navigate to="/orders" replace />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Area */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<RootRedirect />} />

            {/* Admin Routes will be plugged in here */}
            <Route path="admin" element={<ProtectedRoute requireAdmin><RootRedirect /></ProtectedRoute>} />
            <Route path="admin/dashboard" element={<ProtectedRoute requireAdmin><div className="card card-body">Cargando Dashboard...</div></ProtectedRoute>} />
            <Route path="admin/orders" element={<ProtectedRoute requireAdmin><div className="card card-body">Cargando Gestión de Pedidos...</div></ProtectedRoute>} />
            <Route path="admin/companies" element={<ProtectedRoute requireAdmin><div className="card card-body">Cargando Empresas...</div></ProtectedRoute>} />
            <Route path="admin/users" element={<ProtectedRoute requireAdmin><div className="card card-body">Cargando Usuarios...</div></ProtectedRoute>} />
            <Route path="admin/products" element={<ProtectedRoute requireAdmin><div className="card card-body">Cargando Catálogo...</div></ProtectedRoute>} />

            {/* Normal User Routes will be plugged in here */}
            <Route path="orders" element={<div className="card card-body">Cargando Mis Pedidos...</div>} />
            <Route path="orders/new" element={<div className="card card-body">Cargando Crear Pedido...</div>} />
            <Route path="orders/:id/edit" element={<div className="card card-body">Cargando Editar Pedido...</div>} />
            <Route path="products" element={<div className="card card-body">Cargando Catálogo...</div>} />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
