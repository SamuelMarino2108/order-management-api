import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ordersApi } from '../../api/orders.api';
import { productsApi } from '../../api/products.api';
import type {
  ProductResponseDto,
  OrderResponseDto,
  OrderItemCreateDto,
} from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Badge } from '../../components/common/Badge';
import { formatDate, formatNumber } from '../../utils/helpers';
import { getErrorMessage } from '../../api/client';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Package,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface OrderItemRow {
  productId: number;
  productCode: string;
  productName: string;
  productType: string;
  productUnit: string;
  quantity: number;
}

export const OrderEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderResponseDto | null>(null);
  const [availableProducts, setAvailableProducts] = useState<ProductResponseDto[]>([]);
  const [items, setItems] = useState<OrderItemRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Toolbar selector
  const [selectedProductId, setSelectedProductId] = useState<number | ''>('');
  const [itemQuantity, setItemQuantity] = useState<number | ''>(1);

  useEffect(() => {
    const loadOrderAndProducts = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const [orderData, allProducts] = await Promise.all([
          ordersApi.getById(Number(id)),
          productsApi.getAll(),
        ]);
        setOrder(orderData);
        setAvailableProducts(allProducts.filter((p) => p.isActive));

        // Populate items
        const initialItems: OrderItemRow[] = orderData.items.map((i) => ({
          productId: i.productId,
          productCode: i.productCode,
          productName: i.productName,
          productType: i.productType,
          productUnit: i.productUnit,
          quantity: i.quantity,
        }));
        setItems(initialItems);
      } catch (err) {
        setError(getErrorMessage(err, 'Error al cargar los datos del pedido a editar.'));
      } finally {
        setLoading(false);
      }
    };

    loadOrderAndProducts();
  }, [id]);

  const handleAddItem = () => {
    if (!selectedProductId || !itemQuantity || itemQuantity <= 0) return;

    const prod = availableProducts.find((p) => p.id === selectedProductId);
    if (!prod) return;

    const existingIndex = items.findIndex((i) => i.productId === selectedProductId);
    if (existingIndex >= 0) {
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

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !order) return;

    if (items.length === 0) {
      setError('El pedido no puede quedar vacío. Debe contener al menos un producto.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const updatePayload: OrderItemCreateDto[] = items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      }));

      await ordersApi.update(Number(id), { items: updatePayload });
      navigate('/orders');
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          'Error al guardar modificaciones del pedido. Puede haber expirado el límite de 5 días.'
        )
      );
      setSubmitting(false);
    }
  };

  const totalUnits = items.reduce((acc, curr) => acc + curr.quantity, 0);

  if (loading) {
    return <LoadingSpinner text="Cargando información del pedido..." />;
  }

  if (!order) {
    return (
      <div className="alert-box alert-error">
        <AlertCircle size={20} className="alert-icon" />
        <div className="alert-text">No se pudo encontrar el pedido solicitado.</div>
      </div>
    );
  }

  // Check if Order is Closed (>= 5 days)
  if (order.isClosed) {
    return (
      <div>
        <div className="page-header">
          <div className="flex-items-center gap-3">
            <Link to="/orders" className="btn btn-secondary btn-sm">
              <ArrowLeft size={16} />
              Volver a Mis Pedidos
            </Link>
            <div className="page-title-group">
              <h1>Pedido Cerrado #{order.id}</h1>
              <p>Este pedido superó el plazo máximo de 5 días hábiles para edición</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div
              style={{
                display: 'inline-flex',
                padding: '16px',
                borderRadius: '50%',
                backgroundColor: 'var(--warning-50)',
                color: 'var(--warning-600)',
                marginBottom: '16px',
              }}
            >
              <Lock size={40} />
            </div>
            <h2 className="text-xl font-bold" style={{ marginBottom: '8px' }}>
              Pedido Bloqueado para Modificaciones
            </h2>
            <p className="text-secondary" style={{ maxWidth: '520px', margin: '0 auto 24px' }}>
              Por políticas del sistema, los pedidos con más de 5 días desde su creación (
              {formatDate(order.createdAt)}) quedan cerrados y consolidados automáticamente,
              impidiendo cualquier cambio en sus productos o cantidades.
            </p>
            <Link to="/orders" className="btn btn-primary">
              Regresar a la Lista de Pedidos
            </Link>
          </div>
        </div>
      </div>
    );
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
            <h1>Modificar Pedido #{order.id}</h1>
            <p>
              Empresa: <strong>{order.companyName}</strong> | Registrado:{' '}
              {formatDate(order.createdAt)}
            </p>
          </div>
        </div>
        <Badge variant="success" withDot>
          Abierto para Edición (&lt; 5 días)
        </Badge>
      </div>

      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={20} className="alert-icon" />
          <div className="alert-text">{error}</div>
        </div>
      )}

      <div
        className="alert-box alert-info"
        style={{
          backgroundColor: 'var(--primary-50)',
          borderColor: 'var(--primary-200)',
          color: 'var(--primary-900)',
          marginBottom: '20px',
        }}
      >
        <AlertTriangle size={20} className="alert-icon text-primary" />
        <div className="alert-text">
          <strong>Aviso de Auditoría:</strong> Cualquier modificación en los productos o cantidades
          será registrada de forma permanente en el historial de trazabilidad del pedido.
        </div>
      </div>

      <form onSubmit={handleSaveOrder}>
        <div className="card">
          <div className="card-header">
            <div className="flex-items-center gap-2">
              <Package size={18} className="text-primary" />
              <h2 className="card-title">Gestión de Productos del Pedido</h2>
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
                <label className="form-label" htmlFor="edit-prod-select">
                  Agregar otro producto del catálogo
                </label>
                <select
                  id="edit-prod-select"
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
                <label className="form-label" htmlFor="edit-prod-qty">
                  Cantidad
                </label>
                <input
                  id="edit-prod-qty"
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
                className="btn btn-secondary"
                onClick={handleAddItem}
                disabled={!selectedProductId || !itemQuantity || itemQuantity <= 0}
                style={{ height: '38px' }}
              >
                <Plus size={16} />
                Agregar Fila
              </button>
            </div>

            {/* Items Table */}
            {items.length === 0 ? (
              <div className="empty-state" style={{ padding: '36px 0' }}>
                <AlertCircle size={40} className="empty-state-icon" />
                <h3 className="empty-state-title">No hay productos en el pedido</h3>
                <p className="text-sm">Agregue al menos un producto para poder guardar.</p>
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

          <div className="card-footer flex-between">
            <span className="text-sm font-semibold">
              Total Actual:{' '}
              <strong className="text-primary">{items.length}</strong> productos |{' '}
              <strong className="text-primary">{formatNumber(totalUnits)}</strong> unidades
            </span>

            <div className="flex-items-center gap-3">
              <Link to="/orders" className="btn btn-secondary">
                Cancelar
              </Link>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || items.length === 0}
              >
                <CheckCircle2 size={18} />
                {submitting ? 'Guardando...' : 'Guardar Modificaciones'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
