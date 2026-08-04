import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="card-footer">
      <span className="text-xs text-muted">
        Mostrando <strong className="text-main">{start}</strong> a{' '}
        <strong className="text-main">{end}</strong> de{' '}
        <strong className="text-main">{totalItems}</strong> resultados
      </span>

      <div className="flex-items-center gap-2">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft size={16} />
          Anterior
        </button>
        <span className="text-xs font-semibold px-2">
          Página {page} de {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Siguiente
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
