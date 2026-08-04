import React, { useState } from 'react';
import { Modal } from './Modal';
import { AlertTriangle, AlertCircle, Lock, Eye, EyeOff } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (confirmPassword?: string) => Promise<void> | void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
  requirePassword?: boolean;
  isLoading?: boolean;
  error?: string | null;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  isDanger = false,
  requirePassword = false,
  isLoading = false,
  error = null,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleConfirm = async () => {
    await onConfirm(requirePassword ? password : undefined);
    setPassword('');
    setShowPassword(false);
  };

  const handleClose = () => {
    setPassword('');
    setShowPassword(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClose}
            disabled={isLoading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${isDanger ? 'btn-danger' : 'btn-primary'}`}
            onClick={handleConfirm}
            disabled={isLoading || (requirePassword && !password)}
          >
            {isLoading ? 'Procesando...' : confirmText}
          </button>
        </>
      }
    >
      {error && (
        <div className="alert-box alert-error" style={{ marginBottom: '16px' }}>
          <AlertCircle size={18} className="alert-icon" />
          <div className="alert-text">{error}</div>
        </div>
      )}

      <div className="flex-items-center gap-3" style={{ marginBottom: '16px' }}>
        {isDanger && (
          <div
            style={{
              backgroundColor: 'var(--danger-50)',
              color: 'var(--danger-600)',
              padding: '10px',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <AlertTriangle size={24} />
          </div>
        )}
        <p className="text-secondary font-medium">{message}</p>
      </div>

      {requirePassword && (
        <div className="form-group" style={{ marginTop: '16px' }}>
          <label className="form-label" htmlFor="confirm-pass">
            Ingrese su contraseña de Administrador para confirmar:
          </label>
          <div className="input-group">
            <span className="input-icon">
              <Lock size={16} />
            </span>
            <input
              id="confirm-pass"
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              placeholder="Su contraseña de Administrador"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <button
              type="button"
              className="input-action-btn"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
