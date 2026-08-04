import React, { useState, useEffect, useMemo } from 'react';
import { productsApi } from '../../api/products.api';
import type { ProductResponseDto } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { SortableTh } from '../../components/common/SortableTh';
import { getErrorMessage } from '../../api/client';
import { Package, Search, AlertCircle, RotateCcw } from 'lucide-react';

export const ProductsCatalogPage: React.FC = () => {
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [error, setError] = useState<string | null>(null);

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productsApi.getAll();
      // Operators only see active products
      setProducts(data.filter((p) => p.isActive));
    } catch (err) {
      setError(getErrorMessage(err, 'Error al consultar el catálogo de productos.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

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
  };

  const hasActiveFilters = Boolean(searchTerm || typeFilter);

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
        return matchesSearch && matchesType;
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
          default:
            comparison = 0;
        }
        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [products, searchTerm, typeFilter, sortField, sortDirection]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-group">
          <h1>Catálogo de Productos</h1>
          <p>Consulte los productos y materiales disponibles para pedidos</p>
        </div>
      </div>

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
              <option value="">Todas las Categorías</option>
              {distinctTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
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
            Total Disponibles: {filteredAndSortedProducts.length} productos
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
                  ? 'No hay productos que coincidan con los filtros aplicados.'
                  : 'El catálogo no tiene productos activos registrados.'}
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
                      style={{ width: '120px' }}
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
                      Categoría / Tipo
                    </SortableTh>
                    <SortableTh
                      field="unit"
                      currentSortField={sortField}
                      currentSortDirection={sortDirection}
                      onSort={handleSort}
                    >
                      Unidad de Medida
                    </SortableTh>
                    <th>Disponibilidad</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedProducts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <span className="badge badge-neutral font-bold">{p.code}</span>
                      </td>
                      <td className="font-semibold">{p.name}</td>
                      <td>
                        <span className="badge badge-info">{p.type}</span>
                      </td>
                      <td className="text-muted font-medium">{p.unit}</td>
                      <td>
                        <Badge variant="success" withDot>
                          Disponible
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
