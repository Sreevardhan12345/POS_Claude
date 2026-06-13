import React, { useEffect, useState } from "react";
import api from "../api";
import { formatINR, toNumber } from "../utils";

export default function ProductList({ products, onProductsUpdate }) {
  const [newProduct, setNewProduct] = useState({ sku: "", name: "", price: 0, quantity: 0, description: "", category_id: "", tag_input: "" });
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [importFile, setImportFile] = useState(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    async function loadMetadata() {
      try {
        const [categoryResponse, tagResponse] = await Promise.all([
          api.get("categories/"),
          api.get("tags/"),
        ]);
        setCategories(categoryResponse.data);
        setTags(tagResponse.data);
      } catch (error) {
        setCategories([]);
        setTags([]);
      }
    }
    loadMetadata();
  }, []);

  const createProduct = async () => {
    const payload = {
      sku: newProduct.sku,
      name: newProduct.name,
      description: newProduct.description,
      price: newProduct.price,
      quantity: newProduct.quantity,
    };
    if (newProduct.category_id) {
      payload.category_id = newProduct.category_id;
    }

    const tagNames = newProduct.tag_input
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (tagNames.length) {
      const tagIds = [];
      for (const name of tagNames) {
        const existing = tags.find((tag) => tag.name.toLowerCase() === name.toLowerCase());
        if (existing) {
          tagIds.push(existing.id);
          continue;
        }
        const response = await api.post("tags/", { name, color: "#38bdf8" });
        tagIds.push(response.data.id);
        setTags((current) => [...current, response.data]);
      }
      payload.tag_ids = tagIds;
    }

    const response = await api.post("products/", payload);
    onProductsUpdate([...products, response.data]);
    setNewProduct({ sku: "", name: "", price: 0, quantity: 0, description: "", category_id: "", tag_input: "" });
  };

  const exportCsv = async () => {
    const response = await api.get("products/export_csv/", { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "products.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const importCsv = async () => {
    if (!importFile) {
      setFeedback("Select a CSV file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", importFile);

    const response = await api.post("products/import_csv/", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    setFeedback(`Imported ${response.data.created} new products, updated ${response.data.updated}.`);
    setImportFile(null);
    const [productResponse, categoryResponse, tagResponse] = await Promise.all([
      api.get("products/"),
      api.get("categories/"),
      api.get("tags/"),
    ]);
    onProductsUpdate(productResponse.data);
    setCategories(categoryResponse.data);
    setTags(tagResponse.data);
  };

  return (
    <div>
      <h2>Products</h2>
      <div className="form-grid">
        <label>
          SKU
          <input value={newProduct.sku} onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })} />
        </label>
        <label>
          Name
          <input value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} />
        </label>
        <label>
          Category
          <select value={newProduct.category_id} onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}>
            <option value="">-- None --</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tags
          <input
            value={newProduct.tag_input}
            onChange={(e) => setNewProduct({ ...newProduct, tag_input: e.target.value })}
            placeholder="comma-separated tags"
          />
        </label>
        <label>
          Price
          <input type="number" step="0.01" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: toNumber(e.target.value) })} />
        </label>
        <label>
          Quantity
          <input type="number" value={newProduct.quantity} onChange={(e) => setNewProduct({ ...newProduct, quantity: parseInt(e.target.value, 10) })} />
        </label>
        <label className="wide">
          Description
          <textarea value={newProduct.description} onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })} />
        </label>
      </div>
      <button onClick={createProduct}>Add Product</button>

      <section className="form-grid">
        <div>
          <h3>CSV Import</h3>
          <input type="file" accept="text/csv" onChange={(e) => setImportFile(e.target.files[0])} />
          <button onClick={importCsv}>Import from CSV</button>
        </div>
        <div>
          <h3>CSV Export</h3>
          <p>Export all products, including categories.</p>
          <button onClick={exportCsv}>Download CSV</button>
        </div>
      </section>
      {feedback && <p>{feedback}</p>}

      <section>
        <h3>Inventory</h3>
        {products.length === 0 ? (
          <p>No products available.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Name</th>
                <th>Category</th>
                <th>Tags</th>
                <th>Price</th>
                <th>Qty</th>
              </tr>
            </thead>
            <tbody>
              {[...products].sort((a, b) => a.sku.localeCompare(b.sku)).map((product) => (
                <tr key={product.id}>
                  <td>{product.sku}</td>
                  <td>{product.name}</td>
                  <td>{product.category?.name || "-"}</td>
                  <td>{product.tags?.map((tag) => tag.name).join(", ") || "-"}</td>
                  <td>{formatINR(product.price)}</td>
                  <td>{product.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
