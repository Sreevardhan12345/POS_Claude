import React, { useMemo, useState } from "react";
import api from "../api";
import { formatINR, toNumber } from "../utils";

export default function POS({ products, categories, tags, onSaleCreated }) {
  const [activeTag, setActiveTag] = useState("");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [message, setMessage] = useState("");

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesTag = activeTag ? product.tags?.some((tag) => String(tag.id) === activeTag) : true;
      const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase()) || product.sku.toLowerCase().includes(search.toLowerCase());
      return matchesTag && matchesSearch;
    });
  }, [products, activeTag, search]);

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.product === product.id);
      if (existing) {
        return current.map((item) => (item.product === product.id ? { ...item, quantity: item.quantity + 1 } : item));
      }
      return [...current, { product: product.id, name: product.name, unit_price: product.price, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, quantity) => {
    setCart((current) => current
      .map((item) => (item.product === productId ? { ...item, quantity: Math.max(1, quantity) } : item))
      .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (productId) => {
    setCart((current) => current.filter((item) => item.product !== productId));
  };

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity * toNumber(item.unit_price), 0),
    [cart]
  );

  const completeSale = async () => {
    if (cart.length === 0) {
      setMessage("Add items to the cart before completing the sale.");
      return;
    }

    const payload = {
      customer: {
        name: customerName || "Walk-in Customer",
        phone: customerPhone,
      },
      items: cart,
    };

    try {
      const response = await api.post("sales/", payload);
      onSaleCreated((prev) => [response.data, ...prev]);
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setMessage("Sale completed successfully.");
    } catch (error) {
      setMessage("Unable to complete sale. Please try again.");
    }
  };

  return (
    <div className="pos-page">
      <div className="pos-header">
        <div>
          <h2>Point of Sale</h2>
          <p>Fast checkout with category filters and product search.</p>
        </div>
        <div className="pos-search">
          <input
            type="search"
            placeholder="Search products or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="pos-grid">
        <section className="pos-catalog">
          <div className="pos-category-bar tag-filter-bar">
            <button
              className={!activeTag ? "active" : ""}
              onClick={() => setActiveTag("")}
            >
              All
            </button>
            {(tags.length ? tags : []).map((tag) => (
              <button
                key={tag.id}
                className={activeTag === String(tag.id) ? "active" : ""}
                style={{ borderColor: tag.color, color: tag.color }}
                onClick={() => setActiveTag(String(tag.id))}
              >
                {tag.name}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {filteredProducts.sort((a, b) => a.sku.localeCompare(b.sku)).map((product) => (
              <button key={product.id} className="product-card" onClick={() => addToCart(product)}>
                <strong className="product-title">{product.name}</strong>
                <div className="product-tags">
                  {product.tags?.length > 0 ? (
                    product.tags.map((tag) => (
                      <span key={tag.id} className="tag-chip" style={{ backgroundColor: tag.color }}>
                        {tag.name}
                      </span>
                    ))
                  ) : (
                    <span className="product-category">{product.category?.name || "Uncategorized"}</span>
                  )}
                </div>
                <span className="product-price">{formatINR(product.price)}</span>
              </button>
            ))}
            {filteredProducts.length === 0 && <p className="empty-state">No products match your search.</p>}
          </div>
        </section>

        <aside className="pos-cart">
          <div className="cart-header">
            <h3>Cart</h3>
            <span>{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span>
          </div>
          <div className="cart-items">
            {cart.length === 0 ? (
              <p>Your cart is empty.</p>
            ) : (
              cart.map((item) => (
                <div key={item.product} className="cart-item">
                  <div>
                    <strong>{item.name}</strong>
                    <p>{formatINR(item.unit_price)}</p>
                  </div>
                  <div className="cart-controls">
                    <button onClick={() => updateQuantity(item.product, item.quantity - 1)}>-</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product, item.quantity + 1)}>+</button>
                    <button className="remove" onClick={() => removeItem(item.product)}>×</button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="cart-summary">
            <label>
              Customer name
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Walk-in customer" />
            </label>
            <label>
              Phone
              <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Optional" />
            </label>
            <div className="totals">
              <span>Total</span>
              <strong>{formatINR(total)}</strong>
            </div>
            <button className="primary" onClick={completeSale}>Complete Payment</button>
            {message && <p className="pos-message">{message}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
