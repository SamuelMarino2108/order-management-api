import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { adminApi } from '../../api/admin.api';
import { companiesApi } from '../../api/companies.api';
import type {
  OrderResponseDto,
  CompanyResponseDto,
  OrderHistoryDto,
  PaginatedResult,
} from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { Pagination } from '../../components/common/Pagination';
import { SortableTh } from '../../components/common/SortableTh';
import { formatDate, formatNumber } from '../../utils/helpers';
import { getErrorMessage } from '../../api/client';
import {
  ShoppingCart,
  FileSpreadsheet,
  Search,
  Eye,
  History,
  AlertTriangle,
  AlertCircle,
  Filter,
  RotateCcw,
} from 'lucide-react';
import axios from 'axios';

export const AdminOrdersPage: React.FC = () => {
  const [ordersResult, setOrdersResult] = useState<PaginatedResult<OrderResponseDto>>({
    totalItems: 0,
    page: 1,
    pageSize: 10,
    totalPages: 1,
    data: [],
  });
  const [companies, setCompanies] = useState<CompanyResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [companyId, setCompanyId] = useState<number | ''>('');
  const [isClosed, setIsClosed] = useState<boolean | ''>('');
  const [searchId, setSearchId] = useState('');
  const [page, setPage] = useState(1);
  const [sortField, setSortField] = useState('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Modals
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [exportWarningModalOpen, setExportWarningModalOpen] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<OrderResponseDto | null>(null);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryDto[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadCompanies = async () => {
    try {
      const data = await companiesApi.getAll(true);
      setCompanies(data);
    } catch {
      // ignore
    }
  };

  const loadOrders = useCallback(async (currentPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminApi.getOrders({
        companyId,
        isClosed,
        searchId: searchId.trim() || undefined,
        page: currentPage,
        pageSize: 10,
      });
      setOrdersResult(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cargar los pedidos globales.'));
    } finally {
      setLoading(false);
    }
  }, [companyId, isClosed, searchId, page]);

  useEffect(() => {
    loadCompanies();
  }, []);

  useEffect(() => {
    loadOrders(page);
  }, [page, companyId, isClosed, loadOrders]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadOrders(1);
  };

  const handleResetFilters = () => {
    setCompanyId('');
    setIsClosed('');
    setSearchId('');
    setPage(1);
  };

  const handleOpenDetail = (order: OrderResponseDto) => {
    setSelectedOrder(order);
    setDetailModalOpen(true);
  };

  const handleOpenHistory = async (order: OrderResponseDto) => {
    setSelectedOrder(order);
    setOrderHistory([]);
    setHistoryModalOpen(true);
    setLoadingHistory(true);
    try {
      const hist = await adminApi.getOrderHistory(order.id);
      setOrderHistory(hist);
    } catch (err) {
      setError(getErrorMessage(err, 'Error al cargar historial del pedido.'));
    } finally {
      setLoadingHistory(false);
    }
  };

  const triggerExport = async (confirmOpen = false) => {
    setExporting(true);
    setError(null);
    try {
      const blob = await adminApi.exportExcel({
        companyId,
        isClosed,
        searchId: searchId.trim() || undefined,
        confirmExportOpen: confirmOpen,
      });

      // Download file in browser
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `Reporte_Pedidos_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setExportWarningModalOpen(false);
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 400) {
        // Backend returned that there are open orders requiring confirmation
        setExportWarningModalOpen(true);
      } else {
        setError(getErrorMessage(err, 'Error al exportar archivo Excel.'));
      }
    } finally {
      setExporting(false);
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

  const sortedOrders = useMemo(() => {
    const list = [...ordersResult.data];
    return list.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'id':
          comparison = a.id - b.id;
          break;
        case 'companyName':
          comparison = a.companyName.localeCompare(b.companyName, 'es', { sensitivity: 'base' });
          break;
        case 'creatorName': {
          const aCreator = a.creatorName || `Usuario #${a.createdById}`;
          const bCreator = b.creatorName || `Usuario #${b.createdById}`;
          comparison = aCreator.localeCompare(bCreator, 'es', { sensitivity: 'base' });
          break;
        }
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'isClosed':
          comparison = (a.isClosed === b.isClosed) ? 0 : a.isClosed ? 1 : -1;
          break;
        case 'itemCount':
          comparison = a.items.length - b.items.length;
          break;
        default:
          comparison = 0;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [ordersResult.data, sortField, sortDirection]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Gestión Global de Pedidos</h1>
          <p>Supervisión, auditoría y exportación de pedidos de todas las empresas</p>
        </div>
        <button
          type="button"
          className="btn btn-success"
          onClick={() => triggerExport(false)}
          disabled={exporting}
        >
          <FileSpreadsheet size={18} />
          {exporting ? 'Generando Excel...' : 'Exportar a Excel (.xlsx)'}
        </button>
      </div>

      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={20} className="alert-icon" />
          <div className="alert-text">{error}</div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="card-body" style={{ padding: '16px 20px' }}>
          <form onSubmit={handleSearchSubmit} className="filter-bar" style={{ margin: 0 }}>
            {/* Search by ID */}
            <div className="input-group" style={{ width: '200px' }}>
              <span className="input-icon">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="ID de Pedido..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
              />
            </div>

            {/* Filter by Company */}
            <select
              className="form-select"
              style={{ width: '220px' }}
              value={companyId}
              onChange={(e) => {
                setCompanyId(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
            >
              <option value="">Todas las Empresas</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Filter by Status */}
            <select
              className="form-select"
              style={{ width: '180px' }}
              value={isClosed === '' ? '' : isClosed ? 'true' : 'false'}
              onChange={(e) => {
                const val = e.target.value;
                setIsClosed(val === '' ? '' : val === 'true');
                setPage(1);
              }}
            >
              <option value="">Todos los Estados</option>
              <option value="false">Abiertos (&lt;5 días)</option>
              <option value="true">Cerrados (&ge;5 días)</option>
            </select>

            <button type="submit" className="btn btn-primary btn-sm">
              <Filter size={14} />
              Filtrar
            </button>

            {(companyId !== '' || isClosed !== '' || searchId) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetFilters}
              >
                <RotateCcw size={14} />
                Limpiar Filtros
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Orders Table Card */}
      <div className="card">
        <div className="card-header flex-between">
          <h2 className="card-title">Listado de Pedidos</h2>
          <span className="text-xs text-muted font-medium">
            Total Encontrados: {ordersResult.totalItems}
          </span>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner text="Cargando pedidos..." />
          ) : ordersResult.data.length === 0 ? (
            <div className="empty-state">
              <ShoppingCart size={40} className="empty-state-icon" />
              <h3 className="empty-state-title">No se encontraron pedidos</h3>
              <p className="text-sm">No hay registros que coincidan con los criterios de búsqueda.</p>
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
                      style={{ width: '100px' }}
                    >
                      Pedido #
                    </SortableTh>
                    <SortableTh
                      field="companyName"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Empresa
                    </SortableTh>
                    <SortableTh
                      field="creatorName"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Creado Por
                    </SortableTh>
                    <SortableTh
                      field="createdAt"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Fecha Registro
                    </SortableTh>
                    <SortableTh
                      field="isClosed"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Estado
                    </SortableTh>
                    <SortableTh
                      field="itemCount"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Cant. Productos
                    </SortableTh>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedOrders.map((order) => {
                    const totalUnits = order.items.reduce(
                      (acc, curr) => acc + Number(curr.quantity),
                      0
                    );
                    return (
                      <tr key={order.id}>
                        <td>
                          <span className="badge badge-neutral font-bold">#{order.id}</span>
                        </td>
                        <td className="font-semibold">{order.companyName}</td>
                        <td className="text-muted text-xs">
                          {order.creatorName || `Usuario #${order.createdById}`}
                        </td>
                        <td className="text-muted">{formatDate(order.createdAt)}</td>
                        <td>
                          <Badge variant={order.isClosed ? 'neutral' : 'success'} withDot>
                            {order.isClosed ? 'Cerrado' : 'Abierto'}
                          </Badge>
                        </td>
                        <td>
                          <span className="font-medium text-xs">
                            {order.items.length} ítems ({formatNumber(totalUnits)} uds.)
                          </span>
                        </td>
                        <td>
                          <div
                            className="flex-items-center gap-2"
                            style={{ justifyContent: 'flex-end' }}
                          >
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleOpenDetail(order)}
                              title="Ver Detalle de Productos"
                            >
                              <Eye size={14} />
                              Ver Detalle
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleOpenHistory(order)}
                              title="Historial de Modificaciones"
                            >
                              <History size={14} className="text-primary" />
                              Auditoría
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

        <Pagination
          page={ordersResult.page}
          totalPages={ordersResult.totalPages}
          totalItems={ordersResult.totalItems}
          pageSize={ordersResult.pageSize}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* Order Detail Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={`Detalle de Pedido #${selectedOrder?.id} - ${selectedOrder?.companyName}`}
        size="lg"
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setDetailModalOpen(false)}
          >
            Cerrar
          </button>
        }
      >
        {selectedOrder && (
          <div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
                marginBottom: '20px',
                padding: '12px 16px',
                backgroundColor: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <div>
                <span className="text-xs text-muted">Fecha de Creación:</span>
                <div className="font-semibold text-sm">{formatDate(selectedOrder.createdAt)}</div>
              </div>
              <div>
                <span className="text-xs text-muted">Creado Por:</span>
                <div className="font-semibold text-sm">{selectedOrder.creatorName}</div>
              </div>
              <div>
                <span className="text-xs text-muted">Estado del Pedido:</span>
                <div>
                  <Badge variant={selectedOrder.isClosed ? 'neutral' : 'success'} withDot>
                    {selectedOrder.isClosed ? 'Cerrado' : 'Abierto para Edición'}
                  </Badge>
                </div>
              </div>
            </div>

            <h4 className="text-sm font-bold" style={{ marginBottom: '10px' }}>
              Ítems del Pedido:
            </h4>
            <div className="table-container" style={{ border: '1px solid var(--border-color)' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Unidad</th>
                    <th style={{ textAlign: 'right' }}>Cantidad</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="badge badge-neutral font-semibold">
                          {item.productCode}
                        </span>
                      </td>
                      <td className="font-semibold">{item.productName}</td>
                      <td>
                        <span className="badge badge-info">{item.productType}</span>
                      </td>
                      <td className="text-muted">{item.productUnit}</td>
                      <td
                        style={{
                          textAlign: 'right',
                          fontWeight: 700,
                          color: 'var(--primary-700)',
                        }}
                      >
                        {formatNumber(item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      {/* Order Audit History Modal */}
      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={`Historial de Auditoría - Pedido #${selectedOrder?.id}`}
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
          <LoadingSpinner text="Cargando trazabilidad del pedido..." />
        ) : orderHistory.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px 0' }}>
            <History size={36} className="empty-state-icon" />
            <h3 className="empty-state-title">Sin modificaciones registradas</h3>
            <p className="text-sm">Este pedido no ha sufrido modificaciones desde su creación.</p>
          </div>
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Cambio Realizado</th>
                  <th>Valor Anterior</th>
                  <th>Valor Nuevo</th>
                  <th>Modificado Por</th>
                  <th>Fecha y Hora</th>
                </tr>
              </thead>
              <tbody>
                {orderHistory.map((h) => (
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

      {/* Warning Modal when Exporting includes Open Orders */}
      <Modal
        isOpen={exportWarningModalOpen}
        onClose={() => setExportWarningModalOpen(false)}
        title="Confirmación de Exportación"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setExportWarningModalOpen(false)}
              disabled={exporting}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => triggerExport(true)}
              disabled={exporting}
            >
              {exporting ? 'Exportando...' : 'Exportar de Todos Modos'}
            </button>
          </>
        }
      >
        <div className="flex-items-center gap-3">
          <div
            style={{
              backgroundColor: 'var(--warning-50)',
              color: 'var(--warning-600)',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <AlertTriangle size={28} />
          </div>
          <div>
            <h4 className="font-bold text-base">Atención: Hay pedidos abiertos</h4>
            <p className="text-sm text-secondary" style={{ marginTop: '4px' }}>
              La consulta incluye uno o más pedidos con menos de 5 días de creados que aún están
              abiertos para modificación. ¿Desea continuar con la exportación a Excel?
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
};
