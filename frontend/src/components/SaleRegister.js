import React, { useMemo, useState } from "react";
import api from "../api";
import { formatINR, toNumber } from "../utils";

export default function SaleRegister({ products, onSaleCreated }) {
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.product === product.id);
      if (existing) {
        return current.map((item) => item.product === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...current, { product: product.id, quantity: 1, unit_price: product.price }];
    });
  };

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity * toNumber(item.unit_price), 0),
    [cart]
  );

  const submitSale = async () => {
    const response = await api.post("sales/", { customer, items: cart });
    onSaleCreated((prev) => [response.data, ...prev]);
    setCart([]);
    setCustomer({ name: "", email: "", phone: "" });
  };

  return (
    <div>
      <h2>Sale Register</h2>
      <section className="split-panel">
        <div>
          <h3>Customer</h3>
          <label>
            Name
            <input value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
          </label>
          <label>
            Email
            <input value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />
          </label>
          <label>
            Phone
            <input value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
          </label>
        </div>
        <div>
          <h3>Current Cart</h3>
          {cart.length === 0 ? (
            <p>No items in cart.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {cart.map((item, index) => (
                  <tr key={index}>
                    <td>{products.find((p) => p.id === item.product)?.name || "Product"}</td>
                    <td>{item.quantity}</td>
                    <td>{formatINR(item.unit_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="total">Total: {formatINR(total)}</p>
          <button disabled={cart.length === 0} onClick={submitSale}>Complete Sale</button>
        </div>
      </section>
      <section>
        <h3>Products</h3>
        <div className="button-grid">
          {products.map((product) => (
            <button key={product.id} onClick={() => addToCart(product)}>
              {product.name} ({formatINR(product.price)})
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
