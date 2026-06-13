import React from "react";
import { formatINR } from "../utils";

export default function Reports({ sales }) {
  return (
    <div>
      <h2>Reports</h2>
      <p>{sales.length === 0 ? "No sales yet." : "Recent sales data"}</p>
      {sales.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Date</th>
              <th>Cashier</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => (
              <tr key={sale.id}>
                <td>{sale.id}</td>
                <td>{new Date(sale.created_at).toLocaleString()}</td>
                <td>{sale.created_by || "Unknown"}</td>
                <td>{formatINR(sale.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
