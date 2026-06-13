import React, { useEffect, useState } from "react";
import api from "../api";

const roleOptions = ["owner", "manager", "staff"];

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "staff" });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("users/");
      setUsers(response.data.results || response.data);
    } catch (err) {
      setError("Unable to load users.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    try {
      await api.post("users/", form);
      setForm({ username: "", email: "", password: "", role: "staff" });
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to create user.");
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await api.delete(`users/${userId}/`);
      fetchUsers();
    } catch (err) {
      setError("Unable to delete user.");
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <h2>Users</h2>
      </div>
      <div className="page-content">
        <section className="panel">
          <h3>Add User</h3>
          <form className="form-grid" onSubmit={handleCreate}>
            <label>
              Username
              <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            </label>
            <label>
              Email
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label>
              Password
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </label>
            <label>
              Role
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {roleOptions.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </label>
            <button type="submit">Create user</button>
          </form>
          {error && <div className="form-error">{error}</div>}
        </section>

        <section className="panel">
          <h3>Active Users</h3>
          {loading ? (
            <div>Loading users…</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.username}</td>
                    <td>{user.email || "—"}</td>
                    <td>{user.role || "staff"}</td>
                    <td>
                      <button className="small-button" onClick={() => handleDelete(user.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
