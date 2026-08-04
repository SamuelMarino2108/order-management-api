import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { Lock, Mail, Eye, EyeOff, AlertCircle, ArrowRight, PackageCheck } from 'lucide-react';
import axios from 'axios';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inactiveContact, setInactiveContact] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInactiveContact(null);

    if (!email.trim() || !password) {
      setError('Por favor complete todos los campos.');
      return;
    }

    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname;
      navigate(from || '/');
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        const data = err.response.data as { message?: string; contact?: string };
        setError(data?.message || 'Cuenta inactiva.');
        if (data?.contact) {
          setInactiveContact(data.contact);
        }
      } else {
        setError(getErrorMessage(err, 'Credenciales incorrectas o error en el servidor.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setEmail('admin@ordermanagement.com');
    setPassword('AdminPassword123!');
    setError(null);
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        {/* Header / Logo */}
        <div className="login-header">
          <div className="login-logo-badge">
            <PackageCheck size={32} className="text-primary" />
          </div>
          <h1 className="login-title">Order Management</h1>
          <p className="login-subtitle">Gestión integral de pedidos, productos y empresas</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert-box alert-error">
            <AlertCircle size={20} className="alert-icon" />
            <div className="alert-content">
              <p className="alert-text">{error}</p>
              {inactiveContact && (
                <p className="alert-subtext">
                  Contacto de soporte: <a href={`mailto:${inactiveContact}`} className="font-semibold underline">{inactiveContact}</a>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Correo Electrónico
            </label>
            <div className="input-group">
              <span className="input-icon">
                <Mail size={18} />
              </span>
              <input
                id="email"
                type="email"
                required
                className="form-control"
                placeholder="ejemplo@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Contraseña
            </label>
            <div className="input-group">
              <span className="input-icon">
                <Lock size={18} />
              </span>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="input-action-btn"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={loading}
          >
            {loading ? (
              <span className="flex-center gap-2">
                <span className="spinner-border" />
                Iniciando sesión...
              </span>
            ) : (
              <span className="flex-center gap-2">
                Ingresar al Sistema
                <ArrowRight size={18} />
              </span>
            )}
          </button>
        </form>

        {/* Demo Helper Box */}
        <div className="demo-credentials-box">
          <div className="flex-between">
            <span className="text-xs text-muted font-medium">Credencial Administrador inicial:</span>
            <button
              type="button"
              className="btn-link text-xs"
              onClick={fillDemoAdmin}
            >
              Autocompletar
            </button>
          </div>
          <code className="demo-code">
            admin@ordermanagement.com / AdminPassword123!
          </code>
        </div>
      </div>
    </div>
  );
};
