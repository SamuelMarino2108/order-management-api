import React, { useState, useEffect, useMemo } from 'react';
import { productsApi } from '../../api/products.api';
import type {
  ProductResponseDto,
  ProductCreateDto,
  ProductUpdateDto,
  ProductHistoryDto,
} from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { SortableTh } from '../../components/common/SortableTh';
import { formatDate } from '../../utils/helpers';
import { getErrorMessage } from '../../api/client';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  History,
  Search,
  AlertCircle,
  CheckCircle2,
  Layers,
  RotateCcw,
} from 'lucide-react';

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<ProductResponseDto | null>(null);
  const [productHistory, setProductHistory] = useState<ProductHistoryDto[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form fields
  const [formData, setFormData] = useState({
    type: '',
    code: '',
    name: '',
    unit: '',
  });

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productsApi.getAll();
      setProducts(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cargar los productos.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleOpenCreate = () => {
    setFormData({ type: '', code: '', name: '', unit: '' });
    setError(null);
    setCreateModalOpen(true);
  };

  const handleOpenEdit = (p: ProductResponseDto) => {
    setSelectedProduct(p);
    setFormData({
      type: p.type,
      code: p.code,
      name: p.name,
      unit: p.unit,
    });
    setError(null);
    setEditModalOpen(true);
  };

  const handleOpenHistory = async (p: ProductResponseDto) => {
    setSelectedProduct(p);
    setProductHistory([]);
    setHistoryModalOpen(true);
    setLoadingHistory(true);
    try {
      const history = await productsApi.getHistory(p.id);
      setProductHistory(history);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cargar historial del producto.'));
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.type.trim() || !formData.code.trim() || !formData.name.trim() || !formData.unit.trim()) {
      return;
    }

    setActionLoading(true);
    setError(null);
    try {
      const dto: ProductCreateDto = {
        type: formData.type.trim(),
        code: formData.code.trim(),
        name: formData.name.trim(),
        unit: formData.unit.trim(),
      };
      await productsApi.create(dto);
      setCreateModalOpen(false);
      setSuccessMessage('Producto registrado exitosamente.');
      loadProducts();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al crear producto. Verifique que el código no esté duplicado.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !formData.type.trim() || !formData.code.trim() || !formData.name.trim() || !formData.unit.trim()) {
      return;
    }

    setActionLoading(true);
    setError(null);
    try {
      const dto: ProductUpdateDto = {
        type: formData.type.trim(),
        code: formData.code.trim(),
        name: formData.name.trim(),
        unit: formData.unit.trim(),
      };
      await productsApi.update(selectedProduct.id, dto);
      setEditModalOpen(false);
      setSuccessMessage('Producto actualizado exitosamente (cambios registrados en auditoría).');
      loadProducts();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al actualizar el producto.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedProduct) return;
    setActionLoading(true);
    setError(null);
    try {
      await productsApi.delete(selectedProduct.id);
      setDeleteModalOpen(false);
      setSuccessMessage('Producto inactivado exitosamente.');
      loadProducts();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al inactivar el producto.'));
    } finally {
      setActionLoading(false);
    }
  };

  // Types list for filter
  const distinctTypes = Array.from(new Set(products.map((p) => p.type))).filter(Boolean);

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
    setTypeFilter('');
    setStatusFilter('');
  };

  const hasActiveFilters = Boolean(searchTerm || typeFilter || statusFilter);

  const filteredAndSortedProducts = useMemo(() => {
    return products
      .filter((p) => {
        const term = searchTerm.toLowerCase().trim();
        const matchesSearch =
          !term ||
          p.code.toLowerCase().includes(term) ||
          p.name.toLowerCase().includes(term) ||
          p.type.toLowerCase().includes(term) ||
          p.unit.toLowerCase().includes(term);

        const matchesType = !typeFilter || p.type === typeFilter;

        const matchesStatus =
          !statusFilter ||
          (statusFilter === 'active' && p.isActive) ||
          (statusFilter === 'inactive' && !p.isActive);

        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => {
        let comparison = 0;
        switch (sortField) {
          case 'code':
            comparison = a.code.localeCompare(b.code, 'es', { sensitivity: 'base' });
            break;
          case 'name':
            comparison = a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
            break;
          case 'type':
            comparison = a.type.localeCompare(b.type, 'es', { sensitivity: 'base' });
            break;
          case 'unit':
            comparison = a.unit.localeCompare(b.unit, 'es', { sensitivity: 'base' });
            break;
          case 'isActive':
            comparison = a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1;
            break;
          case 'creator': {
            const aCreator = a.creatorName || `Usuario #${a.createdById}`;
            const bCreator = b.creatorName || `Usuario #${b.createdById}`;
            comparison = aCreator.localeCompare(bCreator, 'es', { sensitivity: 'base' });
            break;
          }
          default:
            comparison = 0;
        }
        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [products, searchTerm, typeFilter, statusFilter, sortField, sortDirection]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Catálogo de Productos</h1>
          <p>Gestione el inventario maestro, tipos, unidades y auditoría de cambios</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={18} />
          Nuevo Producto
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
                placeholder="Buscar por código, nombre o unidad..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="form-select"
              style={{ width: '180px' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              title="Filtrar por Categoría / Tipo"
            >
              <option value="">Todos los Tipos</option>
              {distinctTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: '160px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              title="Filtrar por Estado"
            >
              <option value="">Todos los Estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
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
            Mostrando: {filteredAndSortedProducts.length} de {products.length} productos
          </span>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner text="Cargando catálogo..." />
          ) : filteredAndSortedProducts.length === 0 ? (
            <div className="empty-state">
              <Package size={40} className="empty-state-icon" />
              <h3 className="empty-state-title">No se encontraron productos</h3>
              <p className="text-sm">
                {hasActiveFilters
                  ? 'No hay productos que cumplan con los filtros seleccionados.'
                  : 'Aún no hay productos en el catálogo.'}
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
                      field="code"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                      style={{ width: '110px' }}
                    >
                      Código
                    </SortableTh>
                    <SortableTh
                      field="name"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Nombre de Producto
                    </SortableTh>
                    <SortableTh
                      field="type"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Tipo
                    </SortableTh>
                    <SortableTh
                      field="unit"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                      style={{ width: '100px' }}
                    >
                      Unidad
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
                      field="creator"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Registrado Por
                    </SortableTh>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedProducts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <span className="badge badge-neutral font-semibold">{p.code}</span>
                      </td>
                      <td className="font-semibold">{p.name}</td>
                      <td>
                        <span className="badge badge-info">{p.type}</span>
                      </td>
                      <td className="text-muted font-medium">{p.unit}</td>
                      <td>
                        <Badge variant={p.isActive ? 'success' : 'danger'} withDot>
                          {p.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className="text-xs text-muted">
                        {p.creatorName || `Usuario #${p.createdById}`}
                      </td>
                      <td>
                        <div
                          className="flex-items-center gap-2"
                          style={{ justifyContent: 'flex-end' }}
                        >
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenHistory(p)}
                            title="Ver Historial de Cambios"
                          >
                            <History size={14} className="text-primary" />
                            Historial
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenEdit(p)}
                            title="Editar"
                          >
                            <Edit2 size={14} />
                            Editar
                          </button>
                          {p.isActive && (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => {
                                setSelectedProduct(p);
                                setDeleteModalOpen(true);
                              }}
                              title="Inactivar Producto"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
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
        title="Registrar Nuevo Producto"
        size="lg"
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
              form="create-product-form"
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Guardando...' : 'Crear Producto'}
            </button>
          </>
        }
      >
        <form id="create-product-form" onSubmit={handleCreate}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="prod-code">
                Código Único *
              </label>
              <input
                id="prod-code"
                type="text"
                required
                className="form-control"
                placeholder="Ej. PROD-001"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prod-type">
                Tipo / Categoría *
              </label>
              <input
                id="prod-type"
                type="text"
                required
                className="form-control"
                placeholder="Ej. Insumos, Papelería, Ferretería"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="prod-name">
                Nombre del Producto *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                className="form-control"
                placeholder="Ej. Resma de Papel Bond A4"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prod-unit">
                Unidad de Medida *
              </label>
              <input
                id="prod-unit"
                type="text"
                required
                className="form-control"
                placeholder="Ej. Unidad, Caja, Kg"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={`Editar Producto: ${selectedProduct?.name}`}
        size="lg"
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
              form="edit-product-form"
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Guardando cambios...' : 'Guardar Modificación'}
            </button>
          </>
        }
      >
        <form id="edit-product-form" onSubmit={handleEdit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-prod-code">
                Código Único *
              </label>
              <input
                id="edit-prod-code"
                type="text"
                required
                className="form-control"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="edit-prod-type">
                Tipo / Categoría *
              </label>
              <input
                id="edit-prod-type"
                type="text"
                required
                className="form-control"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="edit-prod-name">
                Nombre del Producto *
              </label>
              <input
                id="edit-prod-name"
                type="text"
                required
                className="form-control"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="edit-prod-unit">
                Unidad de Medida *
              </label>
              <input
                id="edit-prod-unit"
                type="text"
                required
                className="form-control"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete / Inactivate Modal */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Inactivar Producto"
        message={`¿Está seguro de que desea inactivar el producto "${selectedProduct?.name}"? Ya no estará disponible para nuevos pedidos.`}
        confirmText="Inactivar Producto"
        isDanger
        isLoading={actionLoading}
      />

      {/* Audit & History Modal */}
      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={`Historial de Cambios: ${selectedProduct?.name} (${selectedProduct?.code})`}
        size="lg"
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setHistoryModalOpen(false)}
          >
            Cerrar
          </button>
        }
      >
        {loadingHistory ? (
          <LoadingSpinner text="Cargando historial de cambios..." />
        ) : productHistory.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px 0' }}>
            <Layers size={36} className="empty-state-icon" />
            <h3 className="empty-state-title">Sin historial de cambios</h3>
            <p className="text-sm">Este producto no registra modificaciones desde su creación.</p>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Campo Modificado</th>
                  <th>Valor Anterior</th>
                  <th>Valor Nuevo</th>
                  <th>Modificado Por</th>
                  <th>Fecha y Hora</th>
                </tr>
              </thead>
              <tbody>
                {productHistory.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <span className="badge badge-info font-semibold">{h.changedField}</span>
                    </td>
                    <td className="text-muted">{h.oldValue || '—'}</td>
                    <td className="font-semibold text-primary">{h.newValue || '—'}</td>
                    <td className="text-xs">{h.changedByUsername || `ID #${h.changedById}`}</td>
                    <td className="text-xs text-muted">{formatDate(h.changedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
};
