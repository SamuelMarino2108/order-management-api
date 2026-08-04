import React, { useState, useEffect } from 'react';
import { companiesApi } from '../../api/companies.api';
import type { CompanyResponseDto, CompanyCreateDto } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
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
} from 'lucide-react';

export const AdminCompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<CompanyResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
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

  const filteredCompanies = companies.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        <div className="card-header flex-between">
          <div className="input-group" style={{ width: '320px' }}>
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
          <span className="text-xs text-muted font-medium">
            Total: {filteredCompanies.length} empresas
          </span>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner text="Cargando empresas..." />
          ) : filteredCompanies.length === 0 ? (
            <div className="empty-state">
              <Building2 size={40} className="empty-state-icon" />
              <h3 className="empty-state-title">No se encontraron empresas</h3>
              <p className="text-sm">
                {searchTerm
                  ? 'No hay empresas que coincidan con la búsqueda.'
                  : 'Aún no hay empresas registradas.'}
              </p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>ID</th>
                    <th>Nombre de Empresa</th>
                    <th>Estado</th>
                    <th>Fecha de Creación</th>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCompanies.map((comp) => (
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
