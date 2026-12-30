import React, { useEffect, useState } from "react";
import { KeyRound, Pencil, Trash2, UserPlus } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
export default function Team() {
  const { user } = useAuth();
  const [people, setPeople] = useState([]),
    [managers, setManagers] = useState([]),
    [admins, setAdmins] = useState([]),
    [editing, setEditing] = useState(null),
    [resetTarget, setResetTarget] = useState(null),
    [newResetPassword, setNewResetPassword] = useState(""),
    [editForm, setEditForm] = useState({
      name: "",
      email: "",
      role: "employee",
      department: "General",
      manager: "",
    }),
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
  const load = () =>
    api.get("/users").then((r) => {
      setPeople(r.data.users);
      if (user.role === "admin") {
        setManagers(r.data.users.filter((x) => x.role === "manager"));
        setAdmins(r.data.users.filter((x) => x.role === "admin"));
      }
    });
  useEffect(() => {
    load();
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
  const currentUserId = user.id || user._id;
  const canManage = (person) =>
    user.role === "admin" ||
    (user.role === "manager" &&
      person.role === "employee" &&
      (person.manager?._id || person.manager)?.toString() ===
        currentUserId?.toString());

  function openEdit(person) {
    setEditForm({
      name: person.name,
      email: person.email,
      role: person.role,
      department: person.department,
      manager: person.manager?._id || person.manager || "",
    });
    setEditing(person);
    setError("");
  }

  async function saveEdit(e) {
    e.preventDefault();
    setError("");
    try {
      await api.patch(`/users/${editing._id}`, {
        ...editForm,
        manager: editForm.manager || null,
      });
      setEditing(null);
      load();
    } catch (e) {
      setError(e.response?.data?.message || "Unable to update user");
    }
  }

  async function remove(person) {
    if (!window.confirm(`Delete ${person.name}?`)) return;
    try {
      await api.delete(`/users/${person._id}`);
      load();
    } catch (e) {
      setError(e.response?.data?.message || "Unable to delete user");
    }
  }
  async function resetPassword(e) {
    e.preventDefault();
    setError("");
    try {
      await api.patch(`/users/${resetTarget._id}/password`, {
        password: newResetPassword,
      });
      setResetTarget(null);
      setNewResetPassword("");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to reset password");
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
                {(user.role === "admin" || user.role === "manager") && (
                  <th>ACTIONS</th>
                )}
              </tr>
            </thead>
            <tbody>
              {people.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="person-cell">
                      <div className="avatar">
                        {p.profilePic ? (
                          <img src={p.profilePic} alt={`${p.name}'s profile`} />
                        ) : (
                          p.name[0]
                        )}
                      </div>
                      <b>{p.name}</b>
                    </div>
                  </td>
                  <td>{p.email}</td>
                  <td>
                    <span className={`role ${p.role}`}>{p.role}</span>
                  </td>
                  <td>{p.department}</td>
                  <td>{p.manager?.name || "—"}</td>
                  {(user.role === "admin" || user.role === "manager") && (
                    <td>
                      {canManage(p) && (
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-button"
                            title="Edit"
                            onClick={() => openEdit(p)}
                          >
                            <Pencil size={15} />
                          </button>
                          {user.role === "admin" && (
                            <button
                              type="button"
                              className="icon-button"
                              title="Reset password"
                              onClick={() => {
                                setResetTarget(p);
                                setNewResetPassword("");
                                setError("");
                              }}
                            >
                              <KeyRound size={15} />
                            </button>
                          )}
                          {p._id !== currentUserId && (
                            <button
                              type="button"
                              className="icon-button danger"
                              title="Delete"
                              onClick={() => remove(p)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  )}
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
            {form.role === "manager" && (
              <>
                <label>Reporting admin</label>
                <select
                  value={form.manager}
                  onChange={(e) =>
                    setForm({ ...form, manager: e.target.value })
                  }
                >
                  <option value="">No admin selected</option>
                  {admins.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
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
      {editing && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={saveEdit}>
            <div className="modal-head">
              <h2>Edit team member</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setEditing(null)}
              >
                ×
              </button>
            </div>
            {error && <div className="error">{error}</div>}
            <label>Full name *</label>
            <input
              required
              value={editForm.name}
              onChange={(e) =>
                setEditForm({ ...editForm, name: e.target.value })
              }
            />
            <label>Email *</label>
            <input
              type="email"
              required
              value={editForm.email}
              onChange={(e) =>
                setEditForm({ ...editForm, email: e.target.value })
              }
            />
            {user.role === "admin" && (
              <>
                <div className="form-grid">
                  <div>
                    <label>Role</label>
                    <select
                      value={editForm.role}
                      onChange={(e) =>
                        setEditForm({ ...editForm, role: e.target.value })
                      }
                    >
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label>Department</label>
                    <input
                      value={editForm.department}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          department: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                {editForm.role === "employee" && (
                  <>
                    <label>Reporting manager</label>
                    <select
                      value={editForm.manager}
                      onChange={(e) =>
                        setEditForm({ ...editForm, manager: e.target.value })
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
                {editForm.role === "manager" && (
                  <>
                    <label>Reporting admin</label>
                    <select
                      value={editForm.manager}
                      onChange={(e) =>
                        setEditForm({ ...editForm, manager: e.target.value })
                      }
                    >
                      <option value="">No admin selected</option>
                      {admins.map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </>
            )}
            {user.role !== "admin" && (
              <>
                <label>Department</label>
                <input
                  value={editForm.department}
                  onChange={(e) =>
                    setEditForm({ ...editForm, department: e.target.value })
                  }
                />
              </>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button className="primary">Save changes</button>
            </div>
          </form>
        </div>
      )}
      {resetTarget && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={resetPassword}>
            <div className="modal-head">
              <h2>Reset password</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setResetTarget(null)}
              >
                ×
              </button>
            </div>
            {error && <div className="error">{error}</div>}
            <p className="muted">
              Set a new password for {resetTarget.name}.
            </p>
            <label>New password * (min. 8 characters)</label>
            <input
              type="password"
              required
              minLength="8"
              value={newResetPassword}
              onChange={(e) => setNewResetPassword(e.target.value)}
            />
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setResetTarget(null)}
              >
                Cancel
              </button>
              <button className="primary">Reset password</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
