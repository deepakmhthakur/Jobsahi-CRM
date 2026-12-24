import React, { useEffect, useState } from "react";
import { UserPlus, Users } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
export default function Team() {
  const { user } = useAuth();
  const [people, setPeople] = useState([]),
    [managers, setManagers] = useState([]),
    [show, setShow] = useState(false),
    [form, setForm] = useState({
      name: "",
      email: "",
      password: "",
      role: "employee",
      department: "General",
      manager: "",
    }),
    [error, setError] = useState("");
  const load = () => api.get("/users").then((r) => setPeople(r.data.users));
  useEffect(() => {
    load();
    if (user.role === "admin")
      api
        .get("/users")
        .then((r) =>
          setManagers(r.data.users.filter((x) => x.role === "manager")),
        );
  }, []);
  async function create(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/auth/users", { ...form, manager: form.manager || null });
      setShow(false);
      setForm({
        name: "",
        email: "",
        password: "",
        role: "employee",
        department: "General",
        manager: "",
      });
      load();
    } catch (e) {
      setError(e.response?.data?.message || "Unable to create user");
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">PEOPLE</p>
          <h1>Team members</h1>
          <p className="muted">View your team and manage workspace accounts.</p>
        </div>
        {user.role === "admin" && (
          <button className="primary" onClick={() => setShow(true)}>
            <UserPlus size={17} /> Add member
          </button>
        )}
      </div>
      <div className="panel table-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>DEPARTMENT</th>
                <th>REPORTS TO</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="person-cell">
                      <div className="avatar">{p.name[0]}</div>
                      <b>{p.name}</b>
                    </div>
                  </td>
                  <td>{p.email}</td>
                  <td>
                    <span className={`role ${p.role}`}>{p.role}</span>
                  </td>
                  <td>{p.department}</td>
                  <td>{p.manager?.name || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {people.length === 0 && (
          <div className="empty">No team members found.</div>
        )}
      </div>
      {show && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={create}>
            <div className="modal-head">
              <h2>Create team member</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setShow(false)}
              >
                ×
              </button>
            </div>
            {error && <div className="error">{error}</div>}
            <label>Full name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <label>Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <label>Temporary password * (min. 8 characters)</label>
            <input
              type="password"
              minLength="8"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <div className="form-grid">
              <div>
                <label>Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label>Department</label>
                <input
                  value={form.department}
                  onChange={(e) =>
                    setForm({ ...form, department: e.target.value })
                  }
                />
              </div>
            </div>
            {form.role === "employee" && (
              <>
                <label>Reporting manager</label>
                <select
                  value={form.manager}
                  onChange={(e) =>
                    setForm({ ...form, manager: e.target.value })
                  }
                >
                  <option value="">No manager selected</option>
                  {managers.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShow(false)}
              >
                Cancel
              </button>
              <button className="primary">Create account</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
