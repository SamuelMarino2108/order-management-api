import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  ShoppingCart,
  PlusCircle,
  Building2,
  Users,
  Package,
  LogOut,
  PackageCheck,
  ShieldAlert,
  Menu,
  X,
} from 'lucide-react';

export const DashboardLayout: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userInitials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div className="app-layout">
      {/* Mobile Backdrop Overlay */}
      {isMobileMenuOpen && (
        <div
          className="mobile-sidebar-backdrop"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header flex-items-center justify-between">
          <div className="flex-items-center gap-2">
            <div className="sidebar-logo-icon">
              <PackageCheck size={22} />
            </div>
            <div>
              <div className="sidebar-brand-text">Order Management</div>
              <span
                className={`sidebar-badge-role ${
                  isAdmin ? 'sidebar-badge-admin' : 'sidebar-badge-normal'
                }`}
              >
                {isAdmin ? 'Administrador' : 'Usuario Normal'}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="btn-icon mobile-close-btn"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {isAdmin ? (
            <>
              <div className="nav-section-title">Administración Global</div>
              <NavLink
                to="/admin/dashboard"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <LayoutDashboard size={18} />
                Dashboard y Métricas
              </NavLink>

              <NavLink
                to="/admin/orders"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <ShoppingCart size={18} />
                Gestión de Pedidos
              </NavLink>

              <NavLink
                to="/admin/companies"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Building2 size={18} />
                Empresas
              </NavLink>

              <NavLink
                to="/admin/users"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Users size={18} />
                Usuarios y Accesos
              </NavLink>

              <NavLink
                to="/admin/products"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Package size={18} />
                Catálogo de Productos
              </NavLink>
            </>
          ) : (
            <>
              <div className="nav-section-title">Operaciones de Pedidos</div>
              <NavLink
                to="/orders"
                end
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <ShoppingCart size={18} />
                Mis Pedidos
              </NavLink>

              <NavLink
                to="/orders/new"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <PlusCircle size={18} />
                Crear Nuevo Pedido
              </NavLink>

              <div className="nav-section-title" style={{ marginTop: '12px' }}>
                Consultas
              </div>
              <NavLink
                to="/products"
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Package size={18} />
                Catálogo de Productos
              </NavLink>
            </>
          )}
        </nav>

        {/* User Footer */}
        <div className="sidebar-footer">
          <div className="user-profile-card">
            <div className="user-avatar">{userInitials}</div>
            <div className="user-info">
              <div className="user-name">{user?.fullName || 'Usuario'}</div>
              <div className="user-email">{user?.email}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-block btn-sm"
            onClick={handleLogout}
            style={{ gap: '6px' }}
          >
            <LogOut size={14} />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content-wrapper">
        <header className="top-navbar">
          <div className="flex-items-center gap-3">
            <button
              type="button"
              className="btn-icon mobile-menu-toggle"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu size={22} />
            </button>

            {!isAdmin && user?.companies && user.companies.length > 0 && (
              <div className="flex-items-center gap-2">
                <span className="text-xs text-muted font-medium mobile-hide">Empresas asignadas:</span>
                <div className="flex-items-center gap-1" style={{ flexWrap: 'wrap' }}>
                  {user.companies.map((c) => (
                    <span key={c.id} className="badge badge-info" style={{ fontSize: '11px' }}>
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {!isAdmin && (!user?.companies || user.companies.length === 0) && (
              <div className="flex-items-center gap-1 text-danger text-xs font-semibold">
                <ShieldAlert size={14} />
                Sin empresas asignadas. Contacte a un administrador.
              </div>
            )}
          </div>

          <div className="flex-items-center gap-3">
            <span className="badge badge-neutral" style={{ fontSize: '12px', padding: '4px 10px' }}>
              {isAdmin ? 'Acceso Administrador' : 'Acceso Operativo'}
            </span>
          </div>
        </header>

        <main className="page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

