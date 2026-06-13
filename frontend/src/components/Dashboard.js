import React from "react";
import { formatINR, toNumber } from "../utils";

export default function Dashboard({ products, sales }) {
  const totalProducts = products.length;
  const totalSales = sales.reduce(
    (sum, sale) => sum + toNumber(sale.total),
    0
  );

  return (
    <div>
      <h2>Dashboard</h2>
      <div className="cards">
        <div className="card">
          <h3>Total Products</h3>
          <p>{totalProducts}</p>
        </div>
        <div className="card">
          <h3>Total Sales</h3>
          <p>{formatINR(totalSales)}</p>
        </div>
      </div>
      <section>
        <h3>Recent Sales</h3>
        {sales.length === 0 ? (
          <p>No sales recorded yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Date</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {sales.slice(0, 5).map((sale) => (
                <tr key={sale.id}>
                  <td>{sale.id}</td>
                  <td>{new Date(sale.created_at).toLocaleString()}</td>
                  <td>{formatINR(sale.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
