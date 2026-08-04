import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ordersApi } from '../../api/orders.api';
import { productsApi } from '../../api/products.api';
import type {
  ProductResponseDto,
  OrderItemCreateDto,
} from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { formatNumber } from '../../utils/helpers';
import { getErrorMessage } from '../../api/client';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Building2,
  Package,
  ShoppingCart,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';

interface OrderItemRow {
  productId: number;
  productCode: string;
  productName: string;
  productType: string;
  productUnit: string;
  quantity: number;
}

export const OrderCreatePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [availableProducts, setAvailableProducts] = useState<ProductResponseDto[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State: Multi-company support
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<number[]>([]);
  const [items, setItems] = useState<OrderItemRow[]>([]);

  // Current item being selected in toolbar
  const [selectedProductId, setSelectedProductId] = useState<number | ''>('');
  const [itemQuantity, setItemQuantity] = useState<number | ''>(1);

  const userCompanies = user?.companies || [];

  useEffect(() => {
    const initData = async () => {
      setLoadingData(true);
      setError(null);
      try {
        const prods = await productsApi.getAll();
        const activeProds = prods.filter((p) => p.isActive);
        setAvailableProducts(activeProds);

        // Auto-select if user has 1 company
        if (userCompanies.length === 1) {
          setSelectedCompanyIds([userCompanies[0].id]);
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Error al inicializar datos para el pedido.'));
      } finally {
        setLoadingData(false);
      }
    };

    initData();
  }, [userCompanies]);

  const toggleCompany = (companyId: number) => {
    setSelectedCompanyIds((prev) =>
      prev.includes(companyId)
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId]
    );
  };

  const handleSelectAllCompanies = () => {
    if (selectedCompanyIds.length === userCompanies.length) {
      setSelectedCompanyIds([]);
    } else {
      setSelectedCompanyIds(userCompanies.map((c) => c.id));
    }
  };

  const handleAddItem = () => {
    if (!selectedProductId || !itemQuantity || itemQuantity <= 0) return;

    const prod = availableProducts.find((p) => p.id === selectedProductId);
    if (!prod) return;

    // Check if already in items
    const existingIndex = items.findIndex((i) => i.productId === selectedProductId);
    if (existingIndex >= 0) {
      // Add quantity to existing item
      const updated = [...items];
      updated[existingIndex].quantity += Number(itemQuantity);
      setItems(updated);
    } else {
      setItems([
        ...items,
        {
          productId: prod.id,
          productCode: prod.code,
          productName: prod.name,
          productType: prod.type,
          productUnit: prod.unit,
          quantity: Number(itemQuantity),
        },
      ]);
    }

    // Reset picker
    setSelectedProductId('');
    setItemQuantity(1);
  };

  const handleUpdateQuantity = (productId: number, newQty: number) => {
    if (newQty <= 0) return;
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: newQty } : i))
    );
  };

  const handleRemoveItem = (productId: number) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCompanyIds.length === 0) {
      setError('Debe seleccionar al menos una razón social / empresa para el pedido.');
      return;
    }
    if (items.length === 0) {
      setError('Debe agregar al menos un producto al pedido.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const orderItems: OrderItemCreateDto[] = items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      }));

      await ordersApi.create({
        companyIds: selectedCompanyIds,
        items: orderItems,
      });

      navigate('/orders');
    } catch (err) {
      setError(getErrorMessage(err, 'Error al registrar el pedido.'));
      setSubmitting(false);
    }
  };

  const totalUnits = items.reduce((acc, curr) => acc + curr.quantity, 0);

  if (loadingData) {
    return <LoadingSpinner text="Preparando formulario de pedido..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div className="flex-items-center gap-3">
          <Link to="/orders" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            Volver
          </Link>
          <div className="page-title-group">
            <h1>Crear Nuevo Pedido</h1>
            <p>Seleccione la(s) razón(es) social(es) y agregue los productos deseados</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={20} className="alert-icon" />
          <div className="alert-text">{error}</div>
        </div>
      )}

      {userCompanies.length === 0 && (
        <div className="alert-box alert-error">
          <AlertCircle size={20} className="alert-icon" />
          <div className="alert-text">
            Usted no tiene ninguna empresa asignada actualmente. No puede registrar pedidos.
            Comuníquese con un Administrador del sistema.
          </div>
        </div>
      )}

      <form onSubmit={handleSubmitOrder}>
        {/* Step 1: Select Companies */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header flex-between">
            <div className="flex-items-center gap-2">
              <Building2 size={18} className="text-primary" />
              <h2 className="card-title">1. Razón Social / Empresa Solicitante</h2>
            </div>
            {userCompanies.length > 1 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleSelectAllCompanies}
              >
                {selectedCompanyIds.length === userCompanies.length
                  ? 'Deseleccionar todas'
                  : 'Seleccionar todas'}
              </button>
            )}
          </div>

          <div className="card-body">
            {userCompanies.length === 1 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '12px 16px',
                  backgroundColor: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-md)',
                  maxWidth: '420px',
                }}
              >
                <Building2 size={20} className="text-primary" />
                <div>
                  <div className="text-xs text-muted">Empresa Asociada (Autocompletada):</div>
                  <div className="font-bold text-sm text-primary">{userCompanies[0].name}</div>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-xs text-muted" style={{ marginBottom: '12px' }}>
                  Seleccione una, varias o todas sus razones sociales asignadas:
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                  {userCompanies.map((c) => {
                    const isChecked = selectedCompanyIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '12px 16px',
                          borderRadius: 'var(--radius-md)',
                          border: isChecked ? '2px solid var(--primary-600)' : '1px solid var(--border-color)',
                          backgroundColor: isChecked ? 'var(--primary-50)' : 'var(--bg-card)',
                          cursor: 'pointer',
                          transition: 'var(--transition-fast)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCompany(c.id)}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--primary-600)' }}
                        />
                        <span className="font-semibold text-sm">{c.name}</span>
                      </label>
                    );
                  })}
                </div>

                {selectedCompanyIds.length > 1 && (
                  <div
                    className="alert-box alert-info"
                    style={{
                      marginTop: '16px',
                      marginBottom: 0,
                      backgroundColor: 'var(--primary-50)',
                      borderColor: 'var(--primary-200)',
                      color: 'var(--primary-900)',
                    }}
                  >
                    <Info size={18} className="alert-icon text-primary" />
                    <div className="alert-text text-xs">
                      <strong>Multi-Empresa:</strong> Ha seleccionado {selectedCompanyIds.length} empresas.
                      Se generarán {selectedCompanyIds.length} órdenes independientes simultáneamente, una para cada razón social.
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Add Items */}
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="card-header">
            <div className="flex-items-center gap-2">
              <Package size={18} className="text-primary" />
              <h2 className="card-title">2. Productos y Cantidades</h2>
            </div>
          </div>

          <div className="card-body">
            {/* Add Item Row Picker */}
            <div
              style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-end',
                padding: '16px',
                backgroundColor: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '20px',
                flexWrap: 'wrap',
              }}
            >
              <div className="form-group" style={{ flex: 2, minWidth: '240px', margin: 0 }}>
                <label className="form-label" htmlFor="prod-select">
                  Seleccionar Producto del Catálogo
                </label>
                <select
                  id="prod-select"
                  className="form-select"
                  value={selectedProductId}
                  onChange={(e) =>
                    setSelectedProductId(e.target.value ? Number(e.target.value) : '')
                  }
                >
                  <option value="">-- Buscar producto --</option>
                  {availableProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.code}] {p.name} ({p.unit}) - {p.type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ width: '130px', margin: 0 }}>
                <label className="form-label" htmlFor="prod-qty">
                  Cantidad
                </label>
                <input
                  id="prod-qty"
                  type="number"
                  min="1"
                  className="form-control"
                  value={itemQuantity}
                  onChange={(e) =>
                    setItemQuantity(e.target.value ? Number(e.target.value) : '')
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddItem();
                    }
                  }}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddItem}
                disabled={!selectedProductId || !itemQuantity || itemQuantity <= 0}
                style={{ height: '38px' }}
              >
                <Plus size={16} />
                Agregar al Pedido
              </button>
            </div>

            {/* Added Items Table */}
            {items.length === 0 ? (
              <div className="empty-state" style={{ padding: '36px 0' }}>
                <ShoppingCart size={40} className="empty-state-icon" />
                <h3 className="empty-state-title">No hay productos agregados al pedido</h3>
                <p className="text-sm">
                  Utilice el selector superior para agregar los productos y cantidades requeridas.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: '110px' }}>Código</th>
                      <th>Producto</th>
                      <th>Categoría</th>
                      <th>Unidad</th>
                      <th style={{ width: '140px', textAlign: 'center' }}>Cantidad</th>
                      <th style={{ width: '80px', textAlign: 'right' }}>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.productId}>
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
                        <td>
                          <input
                            type="number"
                            min="1"
                            className="form-control"
                            style={{
                              width: '100px',
                              textAlign: 'center',
                              margin: '0 auto',
                              padding: '4px 8px',
                              fontWeight: 700,
                            }}
                            value={item.quantity}
                            onChange={(e) =>
                              handleUpdateQuantity(
                                item.productId,
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            }
                          />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleRemoveItem(item.productId)}
                            title="Quitar producto"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Footer Summary & Submit */}
          {items.length > 0 && (
            <div className="card-footer flex-between">
              <div>
                <span className="text-sm font-semibold">
                  Resumen: <strong className="text-primary">{items.length}</strong> productos
                  distintos | <strong className="text-primary">{formatNumber(totalUnits)}</strong> unidades
                  {selectedCompanyIds.length > 1 && (
                    <span className="text-muted"> (por cada una de las {selectedCompanyIds.length} empresas)</span>
                  )}
                </span>
              </div>

              <div className="flex-items-center gap-3">
                <Link to="/orders" className="btn btn-secondary">
                  Cancelar
                </Link>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || selectedCompanyIds.length === 0 || items.length === 0}
                >
                  <CheckCircle2 size={18} />
                  {submitting
                    ? 'Registrando Pedido(s)...'
                    : selectedCompanyIds.length > 1
                    ? `Confirmar y Crear ${selectedCompanyIds.length} Órdenes`
                    : 'Confirmar y Crear Pedido'}
                </button>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
