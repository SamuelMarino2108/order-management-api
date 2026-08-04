import React, { useState, useEffect, useMemo } from 'react';
import { usersApi } from '../../api/users.api';
import { companiesApi } from '../../api/companies.api';
import type {
  UserResponseDto,
  UserCreateDto,
  UserUpdateDto,
  CompanyResponseDto,
} from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { SortableTh } from '../../components/common/SortableTh';
import { formatDate, isUserAdmin } from '../../utils/helpers';
import { getErrorMessage } from '../../api/client';
import {
  Users,
  UserPlus,
  Edit2,
  Trash2,
  Power,
  Search,
  AlertCircle,
  CheckCircle2,
  Building2,
  Lock,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import axios from 'axios';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<UserResponseDto[]>([]);
  const [companies, setCompanies] = useState<CompanyResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [sortField, setSortField] = useState('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  const [selectedUser, setSelectedUser] = useState<UserResponseDto | null>(null);
  const [deleteRequiresPassword, setDeleteRequiresPassword] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form fields
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 1, // 0 = Admin, 1 = Normal
    companyIds: [] as number[],
  });

  // Password visibility states
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showCreateConfirmPassword, setShowCreateConfirmPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showEditConfirmPassword, setShowEditConfirmPassword] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [uList, cList] = await Promise.all([
        usersApi.getAll(),
        companiesApi.getAll(true),
      ]);
      setUsers(uList);
      setCompanies(cList);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cargar los usuarios.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setFormData({
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 1,
      companyIds: [],
    });
    setShowCreatePassword(false);
    setShowCreateConfirmPassword(false);
    setError(null);
    setModalError(null);
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (u: UserResponseDto) => {
    setSelectedUser(u);
    setFormData({
      fullName: u.fullName,
      email: u.email,
      password: '',
      confirmPassword: '',
      role: isUserAdmin(u.role) ? 0 : 1,
      companyIds: u.companies.map((c) => c.id),
    });
    setShowEditPassword(false);
    setShowEditConfirmPassword(false);
    setError(null);
    setModalError(null);
    setEditModalOpen(true);
  };

  const toggleCompanySelection = (companyId: number) => {
    setFormData((prev) => {
      const exists = prev.companyIds.includes(companyId);
      return {
        ...prev,
        companyIds: exists
          ? prev.companyIds.filter((id) => id !== companyId)
          : [...prev.companyIds, companyId],
      };
    });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.email.trim() || !formData.password) {
      setModalError('Por favor complete todos los campos requeridos.');
      return;
    }

    if (formData.password.length < 6) {
      setModalError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setModalError('Las contraseñas no coinciden. Por favor verifique la confirmación.');
      return;
    }

    setActionLoading(true);
    setModalError(null);
    try {
      const dto: UserCreateDto = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
        companyIds: formData.companyIds,
      };
      await usersApi.create(dto);
      setCreateModalOpen(false);
      setModalError(null);
      setSuccessMessage('Usuario creado exitosamente.');
      loadData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setModalError(getErrorMessage(err, 'Error al crear el usuario.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !formData.fullName.trim() || !formData.email.trim()) {
      setModalError('Por favor complete todos los campos requeridos.');
      return;
    }

    if (formData.password.trim()) {
      if (formData.password.length < 6) {
        setModalError('La nueva contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setModalError('Las nuevas contraseñas no coinciden. Por favor verifique la confirmación.');
        return;
      }
    }

    setActionLoading(true);
    setModalError(null);
    try {
      const dto: UserUpdateDto = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password.trim() || undefined,
        role: formData.role,
        companyIds: formData.companyIds,
      };
      await usersApi.update(selectedUser.id, dto);
      setEditModalOpen(false);
      setModalError(null);
      setSuccessMessage('Usuario actualizado exitosamente.');
      loadData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setModalError(getErrorMessage(err, 'Error al actualizar el usuario.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!selectedUser) return;
    setActionLoading(true);
    setError(null);
    try {
      await usersApi.toggleStatus(selectedUser.id, !selectedUser.isActive);
      setStatusModalOpen(false);
      setSuccessMessage(
        `Usuario ${selectedUser.isActive ? 'inactivado' : 'activado'} correctamente.`
      );
      loadData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cambiar estado del usuario.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (confirmPassword?: string) => {
    if (!selectedUser) return;
    setActionLoading(true);
    setError(null);
    setDeleteModalError(null);
    try {
      await usersApi.delete(selectedUser.id, confirmPassword);
      setDeleteModalOpen(false);
      setDeleteRequiresPassword(false);
      setDeleteModalError(null);
      setSuccessMessage('Usuario eliminado correctamente.');
      loadData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.requiresConfirmation) {
        setDeleteRequiresPassword(true);
        setDeleteModalError(
          err.response.data.message ||
            'Este usuario tiene pedidos registrados. Requiere su contraseña de Administrador para confirmar la eliminación.'
        );
      } else {
        const errorMsg = getErrorMessage(err, 'Error al eliminar usuario.');
        if (deleteRequiresPassword) {
          setDeleteModalError(errorMsg);
        } else {
          setError(errorMsg);
          setDeleteModalOpen(false);
        }
      }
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
    setRoleFilter('');
    setStatusFilter('');
    setCompanyFilter('');
  };

  const hasActiveFilters = Boolean(
    searchTerm || roleFilter || statusFilter || companyFilter
  );

  const filteredAndSortedUsers = useMemo(() => {
    return users
      .filter((u) => {
        // Search filter
        const term = searchTerm.toLowerCase().trim();
        const matchesSearch =
          !term ||
          u.fullName.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term);

        // Role filter
        const isAdmin = isUserAdmin(u.role);
        const matchesRole =
          !roleFilter ||
          (roleFilter === 'admin' && isAdmin) ||
          (roleFilter === 'normal' && !isAdmin);

        // Status filter
        const matchesStatus =
          !statusFilter ||
          (statusFilter === 'active' && u.isActive) ||
          (statusFilter === 'inactive' && !u.isActive);

        // Company filter
        const matchesCompany =
          !companyFilter ||
          isAdmin ||
          u.companies.some((c) => c.id === Number(companyFilter));

        return matchesSearch && matchesRole && matchesStatus && matchesCompany;
      })
      .sort((a, b) => {
        let comparison = 0;
        switch (sortField) {
          case 'id':
            comparison = a.id - b.id;
            break;
          case 'fullName':
            comparison = a.fullName.localeCompare(b.fullName, 'es', { sensitivity: 'base' });
            break;
          case 'email':
            comparison = a.email.localeCompare(b.email, 'es', { sensitivity: 'base' });
            break;
          case 'role': {
            const aAdmin = isUserAdmin(a.role) ? 1 : 0;
            const bAdmin = isUserAdmin(b.role) ? 1 : 0;
            comparison = bAdmin - aAdmin;
            break;
          }
          case 'isActive':
            comparison = a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1;
            break;
          case 'createdAt':
            comparison =
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            break;
          default:
            comparison = 0;
        }
        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [
    users,
    searchTerm,
    roleFilter,
    statusFilter,
    companyFilter,
    sortField,
    sortDirection,
  ]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Gestión de Usuarios</h1>
          <p>Administración de cuentas, roles y asignación de empresas</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
          <UserPlus size={18} />
          Nuevo Usuario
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
        <div className="card-header" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="flex-between" style={{ width: '100%', flexWrap: 'wrap', gap: '12px' }}>
            <div className="flex-items-center gap-3" style={{ flexWrap: 'wrap', flex: 1 }}>
              <div className="input-group" style={{ width: '260px' }}>
                <span className="input-icon">
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar por nombre o correo..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {/* Role filter */}
              <select
                className="form-select"
                style={{ width: '170px' }}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                title="Filtrar por Rol"
              >
                <option value="">Todos los Roles</option>
                <option value="admin">Administrador</option>
                <option value="normal">Usuario Normal</option>
              </select>

              {/* Status filter */}
              <select
                className="form-select"
                style={{ width: '150px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                title="Filtrar por Estado"
              >
                <option value="">Todos los Estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
              </select>

              {/* Company filter */}
              <select
                className="form-select"
                style={{ width: '190px' }}
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                title="Filtrar por Empresa"
              >
                <option value="">Todas las Empresas</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {!c.isActive ? '(Inactiva)' : ''}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResetFilters}
                  title="Restablecer todos los filtros"
                >
                  <RotateCcw size={14} />
                  Limpiar
                </button>
              )}
            </div>

            <span className="text-xs text-muted font-medium">
              Mostrando: {filteredAndSortedUsers.length} de {users.length} usuarios
            </span>
          </div>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner text="Cargando lista de usuarios..." />
          ) : filteredAndSortedUsers.length === 0 ? (
            <div className="empty-state">
              <Users size={40} className="empty-state-icon" />
              <h3 className="empty-state-title">No se encontraron usuarios</h3>
              <p className="text-sm">
                {hasActiveFilters
                  ? 'No hay usuarios que coincidan con los filtros aplicados.'
                  : 'Aún no hay usuarios en el sistema.'}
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
                      style={{ width: '75px' }}
                    >
                      ID
                    </SortableTh>
                    <SortableTh
                      field="fullName"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Usuario
                    </SortableTh>
                    <SortableTh
                      field="role"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Rol
                    </SortableTh>
                    <th>Empresas Asignadas</th>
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
                      Creado El
                    </SortableTh>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedUsers.map((u) => {
                    const isAdmin = isUserAdmin(u.role);
                    return (
                      <tr key={u.id}>
                        <td className="text-muted font-medium">#{u.id}</td>
                        <td>
                          <div className="font-semibold">{u.fullName}</div>
                          <div className="text-xs text-muted">{u.email}</div>
                        </td>
                        <td>
                          <Badge variant={isAdmin ? 'info' : 'neutral'}>
                            {isAdmin ? 'Administrador' : 'Normal'}
                          </Badge>
                        </td>
                        <td>
                          {isAdmin ? (
                            <span className="text-xs text-muted italic">Acceso Global (Todas)</span>
                          ) : u.companies.length > 0 ? (
                            <div className="flex-items-center gap-1" style={{ flexWrap: 'wrap' }}>
                              {u.companies.map((c) => (
                                <span
                                  key={c.id}
                                  className="badge badge-neutral"
                                  style={{ fontSize: '11px' }}
                                >
                                  {c.name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-danger font-semibold">Sin empresas</span>
                          )}
                        </td>
                        <td>
                          <Badge variant={u.isActive ? 'success' : 'danger'} withDot>
                            {u.isActive ? 'Activo' : 'Inactivo'}
                          </Badge>
                        </td>
                        <td className="text-muted">{formatDate(u.createdAt)}</td>
                        <td>
                          <div
                            className="flex-items-center gap-2"
                            style={{ justifyContent: 'flex-end' }}
                          >
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleOpenEdit(u)}
                              title="Editar"
                            >
                              <Edit2 size={14} />
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setSelectedUser(u);
                                setStatusModalOpen(true);
                              }}
                              title={u.isActive ? 'Inactivar' : 'Activar'}
                            >
                              <Power
                                size={14}
                                className={u.isActive ? 'text-danger' : 'text-success'}
                              />
                              {u.isActive ? 'Desactivar' : 'Activar'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => {
                                setSelectedUser(u);
                                setDeleteRequiresPassword(false);
                                setDeleteModalOpen(true);
                              }}
                              title="Eliminar"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => {
          setCreateModalOpen(false);
          setModalError(null);
        }}
        title="Crear Nuevo Usuario"
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setCreateModalOpen(false);
                setModalError(null);
              }}
              disabled={actionLoading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="create-user-form"
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Guardando...' : 'Crear Usuario'}
            </button>
          </>
        }
      >
        {modalError && (
          <div className="alert-box alert-error" style={{ marginBottom: '16px' }}>
            <AlertCircle size={18} className="alert-icon" />
            <div className="alert-text">{modalError}</div>
          </div>
        )}
        <form id="create-user-form" onSubmit={handleCreateUser}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="user-fullname">
                Nombre Completo *
              </label>
              <input
                id="user-fullname"
                type="text"
                required
                className="form-control"
                placeholder="Ej. Juan Pérez"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-email">
                Correo Electrónico *
              </label>
              <input
                id="user-email"
                type="email"
                required
                className="form-control"
                placeholder="juan@empresa.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="user-password">
                Contraseña Inicial (mín. 6 car.) *
              </label>
              <div className="input-group">
                <span className="input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="user-password"
                  type={showCreatePassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  className="form-control"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowCreatePassword(!showCreatePassword)}
                  tabIndex={-1}
                  aria-label={showCreatePassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  title={showCreatePassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showCreatePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="user-confirm-password">
                Confirmar Contraseña *
              </label>
              <div className="input-group">
                <span className="input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="user-confirm-password"
                  type={showCreateConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  className="form-control"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, confirmPassword: e.target.value })
                  }
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowCreateConfirmPassword(!showCreateConfirmPassword)}
                  tabIndex={-1}
                  aria-label={
                    showCreateConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  title={
                    showCreateConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                >
                  {showCreateConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {formData.confirmPassword && (
                <div
                  className={`password-match-indicator ${
                    formData.password === formData.confirmPassword ? 'match' : 'mismatch'
                  }`}
                >
                  {formData.password === formData.confirmPassword ? (
                    <>
                      <CheckCircle2 size={13} />
                      <span>Las contraseñas coinciden</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle size={13} />
                      <span>Las contraseñas no coinciden</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '8px' }}>
            <label className="form-label" htmlFor="user-role">
              Rol en el Sistema *
            </label>
            <select
              id="user-role"
              className="form-select"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: Number(e.target.value) })}
            >
              <option value={1}>Usuario Normal (Operador)</option>
              <option value={0}>Administrador</option>
            </select>
          </div>

          {formData.role === 1 && (
            <div className="form-group" style={{ marginTop: '8px' }}>
              <label className="form-label">
                <Building2 size={16} className="inline mr-1" />
                Asignar Empresas Asociadas:
              </label>
              <p className="form-hint" style={{ marginBottom: '10px' }}>
                Seleccione las empresas para las cuales este usuario podrá consultar y crear pedidos.
              </p>
              <div
                style={{
                  maxHeight: '160px',
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 14px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '8px',
                }}
              >
                {companies.filter((c) => c.isActive).length === 0 ? (
                  <p
                    className="text-secondary text-sm"
                    style={{ gridColumn: 'span 2', margin: '4px 0' }}
                  >
                    No hay empresas activas disponibles para asignar.
                  </p>
                ) : (
                  companies
                    .filter((c) => c.isActive)
                    .map((c) => (
                      <label
                        key={c.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          cursor: 'pointer',
                          fontSize: '13px',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={formData.companyIds.includes(c.id)}
                          onChange={() => toggleCompanySelection(c.id)}
                        />
                        <span>{c.name}</span>
                      </label>
                    ))
                )}
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setModalError(null);
        }}
        title={`Editar Usuario #${selectedUser?.id}`}
        size="lg"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setEditModalOpen(false);
                setModalError(null);
              }}
              disabled={actionLoading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="edit-user-form"
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Guardando...' : 'Actualizar'}
            </button>
          </>
        }
      >
        {modalError && (
          <div className="alert-box alert-error" style={{ marginBottom: '16px' }}>
            <AlertCircle size={18} className="alert-icon" />
            <div className="alert-text">{modalError}</div>
          </div>
        )}
        <form id="edit-user-form" onSubmit={handleEditUser}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-user-fullname">
                Nombre Completo *
              </label>
              <input
                id="edit-user-fullname"
                type="text"
                required
                className="form-control"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="edit-user-email">
                Correo Electrónico *
              </label>
              <input
                id="edit-user-email"
                type="email"
                required
                className="form-control"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-user-password">
                Cambiar Contraseña (opcional)
              </label>
              <div className="input-group">
                <span className="input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="edit-user-password"
                  type={showEditPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Dejar en blanco para conservar"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowEditPassword(!showEditPassword)}
                  tabIndex={-1}
                  aria-label={showEditPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  title={showEditPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showEditPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="edit-user-confirm-password">
                Confirmar Nueva Contraseña
              </label>
              <div className="input-group">
                <span className="input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="edit-user-confirm-password"
                  type={showEditConfirmPassword ? 'text' : 'password'}
                  disabled={!formData.password}
                  className="form-control"
                  placeholder="Repetir nueva contraseña"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, confirmPassword: e.target.value })
                  }
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowEditConfirmPassword(!showEditConfirmPassword)}
                  tabIndex={-1}
                  disabled={!formData.password}
                  aria-label={
                    showEditConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  title={
                    showEditConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                >
                  {showEditConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {formData.password && formData.confirmPassword && (
                <div
                  className={`password-match-indicator ${
                    formData.password === formData.confirmPassword ? 'match' : 'mismatch'
                  }`}
                >
                  {formData.password === formData.confirmPassword ? (
                    <>
                      <CheckCircle2 size={13} />
                      <span>Las contraseñas coinciden</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle size={13} />
                      <span>Las contraseñas no coinciden</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '8px' }}>
            <label className="form-label" htmlFor="edit-user-role">
              Rol en el Sistema *
            </label>
            <select
              id="edit-user-role"
              className="form-select"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: Number(e.target.value) })}
            >
              <option value={1}>Usuario Normal (Operador)</option>
              <option value={0}>Administrador</option>
            </select>
          </div>

          {formData.role === 1 && (
            <div className="form-group" style={{ marginTop: '8px' }}>
              <label className="form-label">
                <Building2 size={16} className="inline mr-1" />
                Asignar Empresas Asociadas:
              </label>
              <div
                style={{
                  maxHeight: '160px',
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 14px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '8px',
                }}
              >
                {companies.filter((c) => c.isActive || formData.companyIds.includes(c.id))
                  .length === 0 ? (
                  <p
                    className="text-secondary text-sm"
                    style={{ gridColumn: 'span 2', margin: '4px 0' }}
                  >
                    No hay empresas activas disponibles.
                  </p>
                ) : (
                  companies
                    .filter((c) => c.isActive || formData.companyIds.includes(c.id))
                    .map((c) => (
                      <label
                        key={c.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          cursor: 'pointer',
                          fontSize: '13px',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={formData.companyIds.includes(c.id)}
                          onChange={() => toggleCompanySelection(c.id)}
                        />
                        <span>
                          {c.name}
                          {!c.isActive && (
                            <span
                              style={{
                                marginLeft: '6px',
                                fontSize: '11px',
                                color: 'var(--danger-600)',
                                backgroundColor: 'var(--danger-50)',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                fontWeight: 500,
                              }}
                            >
                              Inactiva
                            </span>
                          )}
                        </span>
                      </label>
                    ))
                )}
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Toggle Status Confirmation Modal */}
      <ConfirmModal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        onConfirm={handleToggleStatus}
        title={selectedUser?.isActive ? 'Desactivar Usuario' : 'Activar Usuario'}
        message={`¿Está seguro de que desea ${
          selectedUser?.isActive ? 'desactivar' : 'activar'
        } al usuario "${selectedUser?.fullName}"?`}
        confirmText={selectedUser?.isActive ? 'Desactivar' : 'Activar'}
        isDanger={selectedUser?.isActive}
        isLoading={actionLoading}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setDeleteRequiresPassword(false);
          setDeleteModalError(null);
        }}
        onConfirm={handleDeleteUser}
        title="Eliminar Usuario"
        message={`¿Está seguro de eliminar permanentemente al usuario "${selectedUser?.fullName}"?`}
        confirmText="Eliminar Usuario"
        isDanger
        requirePassword={deleteRequiresPassword}
        error={deleteModalError}
        isLoading={actionLoading}
      />
    </div>
  );
};
