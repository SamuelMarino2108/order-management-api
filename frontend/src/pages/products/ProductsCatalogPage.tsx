import React, { useState, useEffect } from 'react';
import { productsApi } from '../../api/products.api';
import type { ProductResponseDto } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { getErrorMessage } from '../../api/client';
import { Package, Search, AlertCircle } from 'lucide-react';

export const ProductsCatalogPage: React.FC = () => {
  const [products, setProducts] = useState<ProductResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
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

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !typeFilter || p.type === typeFilter;
    return matchesSearch && matchesType;
  });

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
          <div className="flex-items-center gap-3">
            <div className="input-group" style={{ width: '280px' }}>
              <span className="input-icon">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por código o nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="form-select"
              style={{ width: '180px' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">Todas las Categorías</option>
              {distinctTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-muted font-medium">
            Total Disponibles: {filteredProducts.length} productos
          </span>
        </div>

        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner text="Cargando catálogo..." />
          ) : filteredProducts.length === 0 ? (
            <div className="empty-state">
              <Package size={40} className="empty-state-icon" />
              <h3 className="empty-state-title">No se encontraron productos</h3>
              <p className="text-sm">
                {searchTerm || typeFilter
                  ? 'No hay productos que coincidan con los criterios de búsqueda.'
                  : 'El catálogo no tiene productos activos registrados.'}
              </p>
            </div>
          ) : (
            <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '120px' }}>Código</th>
                    <th>Nombre de Producto</th>
                    <th>Categoría / Tipo</th>
                    <th>Unidad de Medida</th>
                    <th>Disponibilidad</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => (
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
