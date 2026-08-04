import React, { useState, useEffect, useMemo } from 'react';
import { companiesApi } from '../../api/companies.api';
import type { CompanyResponseDto, CompanyCreateDto } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { SortableTh } from '../../components/common/SortableTh';
import { formatDate } from '../../utils/helpers';
import { getErrorMessage } from '../../api/client';
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  Power,
  Search,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';

export const AdminCompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<CompanyResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortField, setSortField] = useState('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  const [selectedCompany, setSelectedCompany] = useState<CompanyResponseDto | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadCompanies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await companiesApi.getAll(true);
      setCompanies(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cargar las empresas.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const handleOpenCreate = () => {
    setCompanyName('');
    setError(null);
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (company: CompanyResponseDto) => {
    setSelectedCompany(company);
    setCompanyName(company.name);
    setError(null);
    setEditModalOpen(true);
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;

    setActionLoading(true);
    setError(null);
    try {
      const dto: CompanyCreateDto = { name: companyName.trim() };
      await companiesApi.create(dto);
      setCreateModalOpen(false);
      setSuccessMessage('Empresa creada exitosamente.');
      loadCompanies();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al crear la empresa.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany || !companyName.trim()) return;

    setActionLoading(true);
    setError(null);
    try {
      const dto: CompanyCreateDto = { name: companyName.trim() };
      await companiesApi.update(selectedCompany.id, dto);
      setEditModalOpen(false);
      setSuccessMessage('Empresa actualizada exitosamente.');
      loadCompanies();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al actualizar la empresa.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!selectedCompany) return;
    setActionLoading(true);
    setError(null);
    try {
      await companiesApi.toggleStatus(selectedCompany.id, !selectedCompany.isActive);
      setStatusModalOpen(false);
      setSuccessMessage(
        `Empresa ${selectedCompany.isActive ? 'inactivada' : 'activada'} correctamente.`
      );
      loadCompanies();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cambiar estado de la empresa.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCompany = async () => {
    if (!selectedCompany) return;
    setActionLoading(true);
    setError(null);
    try {
      await companiesApi.delete(selectedCompany.id);
      setDeleteModalOpen(false);
      setSuccessMessage('Empresa eliminada exitosamente.');
      loadCompanies();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al eliminar la empresa. Puede tener registros asociados.'));
      setDeleteModalOpen(false);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
  };

  const hasActiveFilters = Boolean(searchTerm || statusFilter);

  const filteredAndSortedCompanies = useMemo(() => {
    return companies
      .filter((c) => {
        const term = searchTerm.toLowerCase().trim();
        const matchesSearch = !term || c.name.toLowerCase().includes(term);

        const matchesStatus =
          !statusFilter ||
          (statusFilter === 'active' && c.isActive) ||
          (statusFilter === 'inactive' && !c.isActive);

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        let comparison = 0;
        switch (sortField) {
          case 'id':
            comparison = a.id - b.id;
            break;
          case 'name':
            comparison = a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
            break;
          case 'isActive':
            comparison = a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1;
            break;
          case 'createdAt':
            comparison =
              new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
            break;
          default:
            comparison = 0;
        }
        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [companies, searchTerm, statusFilter, sortField, sortDirection]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Gestión de Empresas</h1>
          <p>Administre las empresas clientes y vinculadas al sistema</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleOpenCreate}
        >
          <Plus size={18} />
          Nueva Empresa
        </button>
      </div>

      {successMessage && (
        <div className="alert-box alert-success">
          <CheckCircle2 size={20} className="alert-icon" />
          <div className="alert-text">{successMessage}</div>
        </div>
      )}

      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={20} className="alert-icon" />
          <div className="alert-text">{error}</div>
        </div>
      )}

      <div className="card">
        <div className="card-header flex-between" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div className="flex-items-center gap-3" style={{ flexWrap: 'wrap' }}>
            <div className="input-group" style={{ width: '280px' }}>
              <span className="input-icon">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Buscar empresa por nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="form-select"
              style={{ width: '160px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              title="Filtrar por Estado"
            >
              <option value="">Todos los Estados</option>
              <option value="active">Activas</option>
              <option value="inactive">Inactivas</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetFilters}
                title="Restablecer filtros"
              >
                <RotateCcw size={14} />
                Limpiar
              </button>
            )}
          </div>

          <span className="text-xs text-muted font-medium">
            Mostrando: {filteredAndSortedCompanies.length} de {companies.length} empresas
          </span>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner text="Cargando empresas..." />
          ) : filteredAndSortedCompanies.length === 0 ? (
            <div className="empty-state">
              <Building2 size={40} className="empty-state-icon" />
              <h3 className="empty-state-title">No se encontraron empresas</h3>
              <p className="text-sm">
                {hasActiveFilters
                  ? 'No hay empresas que coincidan con los filtros aplicados.'
                  : 'Aún no hay empresas registradas.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: '12px' }}
                  onClick={handleResetFilters}
                >
                  <RotateCcw size={14} />
                  Limpiar Filtros
                </button>
              )}
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <SortableTh
                      field="id"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                      style={{ width: '80px' }}
                    >
                      ID
                    </SortableTh>
                    <SortableTh
                      field="name"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Nombre de Empresa
                    </SortableTh>
                    <SortableTh
                      field="isActive"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Estado
                    </SortableTh>
                    <SortableTh
                      field="createdAt"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Fecha de Creación
                    </SortableTh>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedCompanies.map((comp) => (
                    <tr key={comp.id}>
                      <td className="text-muted font-medium">#{comp.id}</td>
                      <td className="font-semibold">{comp.name}</td>
                      <td>
                        <Badge
                          variant={comp.isActive ? 'success' : 'danger'}
                          withDot
                        >
                          {comp.isActive ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </td>
                      <td className="text-muted">{formatDate(comp.createdAt)}</td>
                      <td>
                        <div className="flex-items-center gap-2" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenEdit(comp)}
                            title="Editar"
                          >
                            <Edit2 size={14} />
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setSelectedCompany(comp);
                              setStatusModalOpen(true);
                            }}
                            title={comp.isActive ? 'Inactivar' : 'Activar'}
                          >
                            <Power size={14} className={comp.isActive ? 'text-danger' : 'text-success'} />
                            {comp.isActive ? 'Desactivar' : 'Activar'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => {
                              setSelectedCompany(comp);
                              setDeleteModalOpen(true);
                            }}
                            title="Eliminar"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Crear Nueva Empresa"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCreateModalOpen(false)}
              disabled={actionLoading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="create-company-form"
              className="btn btn-primary"
              disabled={actionLoading || !companyName.trim()}
            >
              {actionLoading ? 'Guardando...' : 'Crear Empresa'}
            </button>
          </>
        }
      >
        <form id="create-company-form" onSubmit={handleCreateCompany}>
          <div className="form-group">
            <label className="form-label" htmlFor="company-name">
              Nombre de la Empresa *
            </label>
            <input
              id="company-name"
              type="text"
              required
              className="form-control"
              placeholder="Ej. Distribuidora Global S.A."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              autoFocus
            />
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={`Editar Empresa #${selectedCompany?.id}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditModalOpen(false)}
              disabled={actionLoading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="edit-company-form"
              className="btn btn-primary"
              disabled={actionLoading || !companyName.trim()}
            >
              {actionLoading ? 'Guardando...' : 'Actualizar'}
            </button>
          </>
        }
      >
        <form id="edit-company-form" onSubmit={handleEditCompany}>
          <div className="form-group">
            <label className="form-label" htmlFor="edit-company-name">
              Nombre de la Empresa *
            </label>
            <input
              id="edit-company-name"
              type="text"
              required
              className="form-control"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              autoFocus
            />
          </div>
        </form>
      </Modal>

      {/* Toggle Status Confirmation Modal */}
      <ConfirmModal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        onConfirm={handleToggleStatus}
        title={selectedCompany?.isActive ? 'Desactivar Empresa' : 'Activar Empresa'}
        message={`¿Está seguro de que desea ${
          selectedCompany?.isActive ? 'desactivar' : 'activar'
        } la empresa "${selectedCompany?.name}"?`}
        confirmText={selectedCompany?.isActive ? 'Desactivar' : 'Activar'}
        isDanger={selectedCompany?.isActive}
        isLoading={actionLoading}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteCompany}
        title="Eliminar Empresa"
        message={`¿Está seguro de eliminar permanentemente la empresa "${selectedCompany?.name}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar Empresa"
        isDanger
        isLoading={actionLoading}
      />
    </div>
  );
};
