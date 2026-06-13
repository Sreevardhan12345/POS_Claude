import React, { useEffect, useState } from "react";
import api from "../api";
import { formatINR } from "../utils";

export default function InventoryCounter({ products, type = "opening" }) {
  const [logs, setLogs] = useState([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(0);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  const pageTitle = type === "opening" ? "Opening Inventory" : "Closing Inventory";

  useEffect(() => {
    async function loadLogs() {
      try {
        const response = await api.get(`inventory-logs/?record_type=${type}&ordering=-date`);
        setLogs(response.data.results || response.data);
      } catch (error) {
        setLogs([]);
      }
    }
    loadLogs();
  }, [type]);

  const submitLog = async () => {
    if (!productId) {
      setMessage("Please select a product for the inventory record.");
      return;
    }

    try {
      const response = await api.post("inventory-logs/", {
        product: productId,
        record_type: type,
        quantity,
        date,
        note,
      });
      setLogs((current) => [response.data, ...current]);
      setMessage("Inventory record saved.");
      setQuantity(0);
      setNote("");
    } catch (error) {
      setMessage("Failed to save inventory record.");
    }
  };

  return (
    <div>
      <h2>{pageTitle}</h2>
      <section className="split-panel">
        <div>
          <h3>Create Inventory Record</h3>
          <label>
            Product
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="product-select">
              <option value="">-- Select product --</option>
              {[...products].sort((a, b) => a.sku.localeCompare(b.sku)).map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} - {product.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantity
            <input type="number" value={quantity} onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 0)} />
          </label>
          <label>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="wide">
            Note
            <textarea value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button onClick={submitLog}>Save Inventory Record</button>
          {message && <p>{message}</p>}
        </div>
        <div>
          <h3>Recent Inventory Logs</h3>
          {logs.length === 0 ? (
            <p>No inventory records yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Date</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.product_name}</td>
                    <td>{log.quantity}</td>
                    <td>{log.date}</td>
                    <td>{log.note || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
