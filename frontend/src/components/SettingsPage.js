import React, { useEffect, useState } from "react";
import api from "../api";

export default function SettingsPage({ settings, onSave }) {
  const [form, setForm] = useState({ name: "", tagline: "", address: "", phone: "", email: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setForm({
      name: settings.name || "",
      tagline: settings.tagline || "",
      address: settings.address || "",
      phone: settings.phone || "",
      email: settings.email || "",
    });
  }, [settings]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      if (settings?.id) {
        await api.patch(`settings/${settings.id}/`, form);
      } else {
        await api.post("settings/", form);
      }
      setMessage("Store settings saved.");
      onSave?.();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save settings.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <h2>Store Settings</h2>
      </div>
      <div className="page-content">
        <section className="panel">
          <form className="form-grid" onSubmit={handleSubmit}>
            <label>
              Store name
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              Tagline
              <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </label>
            <label>
              Address
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </label>
            <label>
              Phone
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </label>
            <label>
              Email
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <button type="submit" disabled={loading}>{loading ? "Saving…" : "Save Settings"}</button>
          </form>
          {message && <div className="form-success">{message}</div>}
          {error && <div className="form-error">{error}</div>}
        </section>
      </div>
    </div>
  );
}
