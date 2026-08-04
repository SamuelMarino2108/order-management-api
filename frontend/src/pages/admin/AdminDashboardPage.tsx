import React, { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../api/admin.api';
import { companiesApi } from '../../api/companies.api';
import type { GlobalStatsDto, DashboardSummaryDto, CompanyResponseDto } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { formatNumber } from '../../utils/helpers';
import {
  ShoppingCart,
  Clock,
  CheckCircle2,
  Building2,
  Users,
  TrendingUp,
  Package,
  BarChart3,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const AdminDashboardPage: React.FC = () => {
  const [globalStats, setGlobalStats] = useState<GlobalStatsDto | null>(null);
  const [companies, setCompanies] = useState<CompanyResponseDto[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | ''>('');
  const [companySummary, setCompanySummary] = useState<DashboardSummaryDto | null>(null);

  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInitialData = async () => {
    setLoadingStats(true);
    setError(null);
    try {
      const [stats, compList] = await Promise.all([
        adminApi.getGlobalStats(),
        companiesApi.getAll(true),
      ]);
      setGlobalStats(stats);
      setCompanies(compList);

      if (compList.length > 0) {
        setSelectedCompanyId(compList[0].id);
      }
    } catch {
      setError('Error al cargar las estadísticas globales.');
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadCompanySummary = useCallback(async (companyId: number) => {
    setLoadingSummary(true);
    try {
      const summary = await adminApi.getCompanySummary(companyId);
      setCompanySummary(summary);
    } catch {
      setCompanySummary(null);
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  useEffect(() => {
    if (typeof selectedCompanyId === 'number' && selectedCompanyId > 0) {
      loadCompanySummary(selectedCompanyId);
    } else {
      setCompanySummary(null);
    }
  }, [selectedCompanyId, loadCompanySummary]);

  if (loadingStats) {
    return <LoadingSpinner text="Cargando métricas del sistema..." />;
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-title-group">
          <h1>Dashboard & Analítica General</h1>
          <p>Visión ejecutiva del rendimiento, pedidos y empresas</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={loadInitialData}
        >
          Actualizar Datos
        </button>
      </div>

      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={20} className="alert-icon" />
          <div className="alert-text">{error}</div>
        </div>
      )}

      {/* Global Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-blue">
            <ShoppingCart size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Total Pedidos</span>
            <span className="stat-value">{globalStats?.totalOrders ?? 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-orange">
            <Clock size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Pedidos Abiertos (&lt;5 días)</span>
            <span className="stat-value">{globalStats?.openOrders ?? 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-green">
            <CheckCircle2 size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Pedidos Cerrados (&ge;5 días)</span>
            <span className="stat-value">{globalStats?.closedOrders ?? 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-purple">
            <Building2 size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Empresas Activas</span>
            <span className="stat-value">{globalStats?.activeCompanies ?? 0}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-teal">
            <Users size={24} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Usuarios Activos</span>
            <span className="stat-value">{globalStats?.activeUsers ?? 0}</span>
          </div>
        </div>
      </div>

      {/* Analytics by Company Section */}
      <div className="card">
        <div className="card-header flex-between">
          <div className="flex-items-center gap-2">
            <BarChart3 size={20} className="text-primary" />
            <h2 className="card-title">Métricas por Empresa</h2>
          </div>
          <div className="flex-items-center gap-2">
            <label htmlFor="companySelect" className="text-xs font-semibold text-muted">
              Seleccionar Empresa:
            </label>
            <select
              id="companySelect"
              className="form-select"
              style={{ width: '220px', padding: '5px 10px', fontSize: '13px' }}
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value ? Number(e.target.value) : '')}
            >
              {companies.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name} {comp.isActive ? '' : '(Inactiva)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="card-body">
          {loadingSummary ? (
            <LoadingSpinner text="Consultando métricas de la empresa seleccionada..." />
          ) : companySummary ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
              {/* Historical Orders Chart */}
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                <div className="flex-items-center gap-2" style={{ marginBottom: '16px' }}>
                  <TrendingUp size={18} className="text-primary" />
                  <h3 className="text-base font-semibold">Histórico de Pedidos Mensuales</h3>
                </div>

                {companySummary.ordersHistory && companySummary.ordersHistory.length > 0 ? (
                  <div style={{ width: '100%', height: '260px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={companySummary.ordersHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="monthName" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                          }}
                        />
                        <Bar dataKey="orderCount" name="Cantidad de Pedidos" fill="#2563eb" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: '36px 0' }}>
                    <p className="text-sm">No hay histórico de pedidos registrado para esta empresa.</p>
                  </div>
                )}
              </div>

              {/* Top Products Table */}
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '16px' }}>
                <div className="flex-items-center gap-2" style={{ marginBottom: '16px' }}>
                  <Package size={18} className="text-primary" />
                  <h3 className="text-base font-semibold">Productos Más Pedidos</h3>
                </div>

                {companySummary.topProducts && companySummary.topProducts.length > 0 ? (
                  <div className="table-container" style={{ border: 'none' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Código</th>
                          <th>Producto</th>
                          <th style={{ textAlign: 'right' }}>Total Unidades</th>
                        </tr>
                      </thead>
                      <tbody>
                        {companySummary.topProducts.map((prod) => (
                          <tr key={prod.productId}>
                            <td>
                              <span className="badge badge-neutral font-medium">{prod.productCode}</span>
                            </td>
                            <td className="font-semibold">{prod.productName}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary-700)' }}>
                              {formatNumber(prod.totalQuantityOrdered)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: '36px 0' }}>
                    <p className="text-sm">No hay productos pedidos en esta empresa aún.</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p className="text-sm">Seleccione una empresa para ver sus gráficos y estadísticas detalladas.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
