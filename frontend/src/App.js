import React, { useEffect, useState } from "react";
import api from "./api";
import Dashboard from "./components/Dashboard";
import InventoryCounter from "./components/InventoryCounter";
import ProductList from "./components/ProductList";
import POS from "./components/POS";
import SaleRegister from "./components/SaleRegister";
import Reports from "./components/Reports";
import LoginPage from "./components/LoginPage";
import SettingsPage from "./components/SettingsPage";
import UsersPage from "./components/UsersPage";

const defaultPages = [
  { name: "dashboard", label: "Dashboard" },
  {
    category: "Counter",
    items: [
      { name: "pos", label: "POS" },
      { name: "sales", label: "Sale Register" },
    ],
  },
  { name: "products", label: "Products" },
  {
    category: "Inventory",
    items: [
      { name: "inventory-opening", label: "Opening" },
      { name: "inventory-closing", label: "Closing" },
    ],
  },
  { name: "reports", label: "Reports" },
];

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [theme, setTheme] = useState("dark");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [sales, setSales] = useState([]);
  const [authUser, setAuthUser] = useState(null);
  const [storeSettings, setStoreSettings] = useState({});

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const token = localStorage.getItem("pos_token");
    if (token) {
      api
        .get("users/me/")
        .then((res) => setAuthUser(res.data))
        .catch(() => {
          localStorage.removeItem("pos_token");
          setAuthUser(null);
        });
    }
    api
      .get("settings/")
      .then((res) => setStoreSettings(res.data))
      .catch(() => setStoreSettings({}));
  }, []);

  useEffect(() => {
    if (!authUser) {
      return;
    }
    api
      .get("products/")
      .then((res) => setProducts(res.data.results || res.data))
      .catch(() => setProducts([]));
    api
      .get("categories/")
      .then((res) => setCategories(res.data.results || res.data))
      .catch(() => setCategories([]));
    api
      .get("tags/")
      .then((res) => setTags(res.data.results || res.data))
      .catch(() => setTags([]));
    api
      .get("sales/")
      .then((res) => setSales(res.data.results || res.data))
      .catch(() => setSales([]));
  }, [authUser]);

  const handleLogin = (user, token) => {
    localStorage.setItem("pos_token", token);
    setAuthUser(user);
    setPage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("pos_token");
    setAuthUser(null);
    setPage("login");
  };

  const refreshStoreSettings = () => {
    api
      .get("settings/")
      .then((res) => setStoreSettings(res.data))
      .catch(() => setStoreSettings({}));
  };

  const pages = [...defaultPages];
  if (authUser?.role === "manager" || authUser?.role === "owner" || authUser?.is_superuser) {
    pages.push({ name: "users", label: "Users" });
    pages.push({ name: "settings", label: "Settings" });
  }

  if (!authUser) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div>{storeSettings.name || "POS Dashboard"}</div>
          <small>{storeSettings.tagline || "Easy sales and inventory"}</small>
        </div>
        {pages.map((item) => {
          if (item.category) {
            return (
              <div key={item.category} className="sidebar-category">
                <div className="category-label">{item.category}</div>
                {item.items.map((subitem) => (
                  <button
                    key={subitem.name}
                    className={page === subitem.name ? "active" : ""}
                    onClick={() => setPage(subitem.name)}
                  >
                    {subitem.label}
                  </button>
                ))}
              </div>
            );
          }
          return (
            <button
              key={item.name}
              className={page === item.name ? "active" : ""}
              onClick={() => setPage(item.name)}
            >
              {item.label}
            </button>
          );
        })}
      </aside>

      <div className="app-header">
        <div className="header-left">
          <div>{storeSettings.name || "POS System"}</div>
          <div className="header-subtitle">{storeSettings.address || "Manage your store, products, and sales"}</div>
        </div>
        <div className="header-actions">
          <button className="theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
            {theme === "dark" ? "🌙" : "☀️"}
          </button>
          <div className="user-chip">
            {authUser.username} ({authUser.role || "staff"})
            <button className="link-button" onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </div>

      <main className="content">
        {page === "dashboard" && <Dashboard products={products} sales={sales} />}
        {page === "pos" && <POS products={products} categories={categories} tags={tags} onSaleCreated={setSales} />}
        {page === "products" && <ProductList products={products} onProductsUpdate={setProducts} />}
        {page === "inventory-opening" && <InventoryCounter products={products} type="opening" />}
        {page === "inventory-closing" && <InventoryCounter products={products} type="closing" />}
        {page === "sales" && <SaleRegister products={products} onSaleCreated={setSales} />}
        {page === "reports" && <Reports sales={sales} />}
        {page === "users" && <UsersPage />}
        {page === "settings" && <SettingsPage onSave={refreshStoreSettings} settings={storeSettings} />}
      </main>
    </div>
  );
}
