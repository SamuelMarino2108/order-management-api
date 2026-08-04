import React from 'react';

interface LoadingSpinnerProps {
  text?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ text = 'Cargando datos...' }) => {
  return (
    <div className="flex-center" style={{ padding: '48px 0', flexDirection: 'column', gap: '12px' }}>
      <div className="spinner-border spinner-primary" style={{ width: '32px', height: '32px', borderWidth: '3px' }} />
      <span className="text-muted font-medium text-sm">{text}</span>
    </div>
  );
};
