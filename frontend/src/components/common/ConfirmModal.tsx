import React, { useState } from 'react';
import { Modal } from './Modal';
import { AlertTriangle } from 'lucide-react';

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
}) => {
  const [password, setPassword] = useState('');

  const handleConfirm = async () => {
    await onConfirm(requirePassword ? password : undefined);
    setPassword('');
  };

  const handleClose = () => {
    setPassword('');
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
          <input
            id="confirm-pass"
            type="password"
            className="form-control"
            placeholder="Su contraseña de Administrador"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
        </div>
      )}
    </Modal>
  );
};
