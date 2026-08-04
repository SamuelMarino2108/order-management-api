import React, { useState, useMemo, useRef, useEffect } from 'react';
import type { ProductResponseDto } from '../../types';
import { Modal } from '../common/Modal';
import {
  Search,
  Plus,
  Package,
  Layers,
  Check,
  X,
  BookOpen,
  ChevronDown,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export interface ProductSelectorProps {
  products: ProductResponseDto[];
  onAddProduct: (product: ProductResponseDto, quantity: number) => void;
  alreadyAddedItemMap?: Record<number, number>;
  disabled?: boolean;
}

export const ProductSelector: React.FC<ProductSelectorProps> = ({
  products,
  onAddProduct,
  alreadyAddedItemMap = {},
  disabled = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<ProductResponseDto | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);

  // Modal specific state
  const [modalSearch, setModalSearch] = useState('');
  const [modalCategory, setModalCategory] = useState<string>('ALL');
  const [modalQuantities, setModalQuantities] = useState<Record<number, number>>({});

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const quantityInputRef = useRef<HTMLInputElement>(null);

  // Distinct categories from products
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.type) set.add(p.type);
    });
    return Array.from(set).sort();
  }, [products]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered and grouped products for dropdown
  const filteredProducts = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'ALL' || p.type === selectedCategory;
      const matchesSearch =
        !term ||
        p.code.toLowerCase().includes(term) ||
        p.name.toLowerCase().includes(term) ||
        p.type.toLowerCase().includes(term) ||
        p.unit.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [products, searchTerm, selectedCategory]);

  const groupedProducts = useMemo(() => {
    const map = new Map<string, ProductResponseDto[]>();
    filteredProducts.forEach((p) => {
      const type = p.type || 'General';
      if (!map.has(type)) {
        map.set(type, []);
      }
      map.get(type)!.push(p);
    });
    return map;
  }, [filteredProducts]);

  // Handle selecting a product from dropdown
  const handleSelectProduct = (product: ProductResponseDto) => {
    setSelectedProduct(product);
    setIsDropdownOpen(false);
    setSearchTerm('');
    // Focus quantity input
    setTimeout(() => {
      quantityInputRef.current?.focus();
      quantityInputRef.current?.select();
    }, 50);
  };

  const handleClearSelection = () => {
    setSelectedProduct(null);
    setQuantity(1);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
  };

  const handleAdd = () => {
    if (!selectedProduct || quantity <= 0) return;
    onAddProduct(selectedProduct, quantity);
    setSelectedProduct(null);
    setQuantity(1);
    setSearchTerm('');
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
  };

  // Modal filtering
  const modalFilteredProducts = useMemo(() => {
    const term = modalSearch.toLowerCase().trim();
    return products.filter((p) => {
      const matchesCategory = modalCategory === 'ALL' || p.type === modalCategory;
      const matchesSearch =
        !term ||
        p.code.toLowerCase().includes(term) ||
        p.name.toLowerCase().includes(term) ||
        p.type.toLowerCase().includes(term) ||
        p.unit.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [products, modalSearch, modalCategory]);

  const handleModalAdd = (product: ProductResponseDto) => {
    const qty = modalQuantities[product.id] || 1;
    if (qty <= 0) return;
    onAddProduct(product, qty);
    setModalQuantities((prev) => ({ ...prev, [product.id]: 1 }));
  };

  return (
    <div className="product-selector-container">
      {/* Category Pills Bar */}
      <div className="product-selector-categories">
        <span className="product-selector-category-label">
          <Layers size={14} /> Agrupar por:
        </span>
        <button
          type="button"
          className={`category-pill ${selectedCategory === 'ALL' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('ALL')}
        >
          Todos ({products.length})
        </button>
        {categories.map((cat) => {
          const count = products.filter((p) => p.type === cat).length;
          return (
            <button
              key={cat}
              type="button"
              className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Main Selector & Controls Row */}
      <div className="product-selector-row">
        {/* Search / Selected Product Input Area */}
        <div className="product-search-wrapper" ref={dropdownRef}>
          {selectedProduct ? (
            /* Selected Product Active Badge */
            <div className="product-selected-card">
              <div className="product-selected-info">
                <span className="badge badge-primary font-bold">{selectedProduct.code}</span>
                <span className="product-selected-name">{selectedProduct.name}</span>
                <span className="badge badge-info text-xs">{selectedProduct.type}</span>
                <span className="text-muted text-xs font-medium">
                  ({selectedProduct.unit})
                </span>
                {alreadyAddedItemMap[selectedProduct.id] ? (
                  <span className="badge badge-success text-xs">
                    ✓ En pedido ({alreadyAddedItemMap[selectedProduct.id]})
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                className="btn-icon text-muted"
                onClick={handleClearSelection}
                title="Cambiar producto seleccionado"
                disabled={disabled}
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            /* Search Input */
            <div className="product-search-input-group">
              <span className="product-search-icon">
                <Search size={16} />
              </span>
              <input
                ref={searchInputRef}
                type="text"
                className="form-control product-search-input"
                placeholder={
                  selectedCategory === 'ALL'
                    ? 'Buscar producto por código, nombre o tipo...'
                    : `Buscar en "${selectedCategory}"...`
                }
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onFocus={() => setIsDropdownOpen(true)}
                disabled={disabled}
              />
              <button
                type="button"
                className="product-search-toggle-btn"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                tabIndex={-1}
                title="Desplegar lista"
              >
                <ChevronDown size={16} />
              </button>
            </div>
          )}

          {/* Autocomplete Dropdown */}
          {isDropdownOpen && !selectedProduct && (
            <div className="product-dropdown-menu">
              <div className="product-dropdown-header">
                <span className="text-xs text-muted font-semibold">
                  {filteredProducts.length} productos disponibles
                  {selectedCategory !== 'ALL' && ` en ${selectedCategory}`}
                </span>
                <button
                  type="button"
                  className="product-dropdown-catalog-link"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    setIsCatalogModalOpen(true);
                  }}
                >
                  <BookOpen size={13} /> Ver en catálogo visual
                </button>
              </div>

              <div className="product-dropdown-list">
                {filteredProducts.length === 0 ? (
                  <div className="product-dropdown-empty">
                    <Package size={24} className="text-muted" />
                    <p className="text-sm">No se encontraron productos coincidentes.</p>
                  </div>
                ) : (
                  Array.from(groupedProducts.entries()).map(([groupType, groupItems]) => (
                    <div key={groupType} className="product-dropdown-group">
                      <div className="product-dropdown-group-title">
                        <Sparkles size={12} className="text-primary" />
                        <span>{groupType}</span>
                        <span className="badge badge-neutral text-xs">{groupItems.length}</span>
                      </div>
                      {groupItems.map((prod) => {
                        const inOrderQty = alreadyAddedItemMap[prod.id];
                        return (
                          <div
                            key={prod.id}
                            className={`product-dropdown-item ${inOrderQty ? 'is-in-order' : ''}`}
                            onClick={() => handleSelectProduct(prod)}
                          >
                            <div className="product-item-main">
                              <span className="badge badge-neutral font-mono text-xs font-bold">
                                {prod.code}
                              </span>
                              <span className="product-item-name">{prod.name}</span>
                            </div>
                            <div className="product-item-meta">
                              <span className="badge badge-info text-xs">
                                {prod.type}
                              </span>
                              <span className="badge badge-neutral text-xs font-semibold">
                                {prod.unit}
                              </span>
                              {inOrderQty ? (
                                <span className="badge badge-success text-xs flex-items-center gap-1">
                                  <Check size={11} /> {inOrderQty} en pedido
                                </span>
                              ) : null}
                              <ArrowRight size={15} className="product-item-arrow" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quantity Input */}
        <div className="product-quantity-group">
          <label className="form-label text-xs font-semibold" htmlFor="order-prod-qty">
            Cantidad:
          </label>
          <div className="product-quantity-stepper">
            <button
              type="button"
              className="qty-btn"
              onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
              disabled={disabled || quantity <= 1}
              tabIndex={-1}
            >
              -
            </button>
            <input
              id="order-prod-qty"
              ref={quantityInputRef}
              type="number"
              min="1"
              className="form-control qty-input"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              disabled={disabled || !selectedProduct}
            />
            <button
              type="button"
              className="qty-btn"
              onClick={() => setQuantity((prev) => prev + 1)}
              disabled={disabled || !selectedProduct}
              tabIndex={-1}
            >
              +
            </button>
          </div>
        </div>

        {/* Add Button */}
        <button
          type="button"
          className="btn btn-primary product-add-btn"
          onClick={handleAdd}
          disabled={disabled || !selectedProduct || quantity <= 0}
        >
          <Plus size={16} />
          Agregar al Pedido
        </button>

        {/* Full Catalog Button */}
        <button
          type="button"
          className="btn btn-secondary product-catalog-btn"
          onClick={() => setIsCatalogModalOpen(true)}
          disabled={disabled}
          title="Abrir catálogo visual con todos los productos"
        >
          <BookOpen size={16} />
          Explorar Catálogo
        </button>
      </div>

      {/* Catalog Modal */}
      {isCatalogModalOpen && (
        <Modal
          isOpen={isCatalogModalOpen}
          onClose={() => setIsCatalogModalOpen(false)}
          title="Catálogo Visual de Productos Disponibles"
          size="lg"
        >
          <div>
            <div
              style={{
                display: 'flex',
                gap: '12px',
                marginBottom: '16px',
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <div className="input-group" style={{ flex: 1, minWidth: '220px' }}>
                <span className="input-icon">
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Buscar por código, nombre o unidad..."
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                />
              </div>

              <select
                className="form-select"
                style={{ width: '180px' }}
                value={modalCategory}
                onChange={(e) => setModalCategory(e.target.value)}
              >
                <option value="ALL">Todas las Categorías</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div
              className="table-container"
              style={{ maxHeight: '420px', overflowY: 'auto' }}
            >
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '110px' }}>Código</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Unidad</th>
                    <th style={{ width: '110px', textAlign: 'center' }}>Cantidad</th>
                    <th style={{ width: '120px', textAlign: 'right' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {modalFilteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '32px' }}>
                        <p className="text-muted">No hay productos que coincidan con la búsqueda.</p>
                      </td>
                    </tr>
                  ) : (
                    modalFilteredProducts.map((p) => {
                      const inOrderQty = alreadyAddedItemMap[p.id];
                      const currentQty = modalQuantities[p.id] || 1;
                      return (
                        <tr key={p.id}>
                          <td>
                            <span className="badge badge-neutral font-bold">{p.code}</span>
                          </td>
                          <td>
                            <div className="font-semibold">{p.name}</div>
                            {inOrderQty ? (
                              <span className="badge badge-success text-xs" style={{ marginTop: '2px' }}>
                                Ya agregado: {inOrderQty} {p.unit}
                              </span>
                            ) : null}
                          </td>
                          <td>
                            <span className="badge badge-info">{p.type}</span>
                          </td>
                          <td className="text-muted font-medium">{p.unit}</td>
                          <td style={{ textAlign: 'center' }}>
                            <input
                              type="number"
                              min="1"
                              className="form-control"
                              style={{
                                width: '75px',
                                textAlign: 'center',
                                margin: '0 auto',
                                padding: '4px',
                              }}
                              value={currentQty}
                              onChange={(e) =>
                                setModalQuantities((prev) => ({
                                  ...prev,
                                  [p.id]: Math.max(1, Number(e.target.value) || 1),
                                }))
                              }
                            />
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleModalAdd(p)}
                            >
                              <Plus size={14} /> Agregar
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
