import React, { useEffect, useState } from "react";
import { Plus, Search, CalendarDays, Filter } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
const blank = {
  title: "",
  description: "",
  assignedTo: "",
  dueDate: "",
  workDate: new Date().toISOString().slice(0, 10),
  priority: "medium",
  category: "General",
};
export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]),
    [people, setPeople] = useState([]),
    [show, setShow] = useState(false),
    [form, setForm] = useState(blank),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [error, setError] = useState("");
  const canAssign = user.role !== "employee";
  const load = () => api.get("/tasks").then((r) => setTasks(r.data.tasks));
  useEffect(() => {
    load();
    if (canAssign)
      api
        .get("/users", { params: { scope: "allAssignable" } })
        .then((r) => setPeople(r.data.users));
  }, []);
  async function create(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/tasks", form);
      setShow(false);
      setForm(blank);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create task");
    }
  }
  async function update(t, changes) {
    try {
      await api.patch(`/tasks/${t._id}`, changes);
      load();
    } catch (e) {
      alert(e.response?.data?.message || "Update failed");
    }
  }
  const filtered = tasks.filter(
    (t) =>
      (!status || t.status === status) &&
      `${t.title} ${t.assignedTo?.name || ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">WORK MANAGEMENT</p>
          <h1>Task board</h1>
          <p className="muted">Assign, organize and track daily work.</p>
        </div>
        {canAssign && (
          <button className="primary" onClick={() => setShow(true)}>
            <Plus size={17} /> Create task
          </button>
        )}
      </div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            placeholder="Search tasks or assignees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-box">
          <Filter size={16} />
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {["todo", "in_progress", "review", "completed", "blocked"].map(
              (s) => (
                <option value={s} key={s}>
                  {s.replace("_", " ")}
                </option>
              ),
            )}
          </select>
        </div>
      </div>
      <div className="panel table-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>TASK</th>
                <th>ASSIGNED TO</th>
                <th>PRIORITY</th>
                <th>DUE DATE</th>
                <th>PROGRESS</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t._id}>
                  <td>
                    <b>{t.title}</b>
                    <small className="cell-sub">{t.category}</small>
                  </td>
                  <td>{t.assignedTo?.name || "—"}</td>
                  <td>
                    <span className={`priority ${t.priority}`}>
                      {t.priority}
                    </span>
                  </td>
                  <td>
                    <CalendarDays size={14} className="inline-icon" />
                    {new Date(t.dueDate).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="progress-cell">
                      <div className="bar">
                        <i style={{ width: `${t.progress}%` }} />
                      </div>
                      <small>{t.progress}%</small>
                    </div>
                  </td>
                  <td>
                    <span className={`status ${t.status}`}>
                      {t.status.replace("_", " ")}
                    </span>
                  </td>
                  <td>
                    {String(t.assignedTo?._id) === String(user.id) ? (
                      <select
                        className="action-select"
                        value={t.status}
                        onChange={(e) =>
                          update(t, {
                            status: e.target.value,
                            progress:
                              e.target.value === "completed" ? 100 : t.progress,
                          })
                        }
                      >
                        <option value="todo">To do</option>
                        <option value="in_progress">In progress</option>
                        <option value="review">Review</option>
                        <option value="completed">Completed</option>
                        <option value="blocked">Blocked</option>
                      </select>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="empty">
                    No matching tasks found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {show && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={create}>
            <div className="modal-head">
              <h2>Create new task</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setShow(false)}
              >
                ×
              </button>
            </div>
            {error && <div className="error">{error}</div>}
            <label>Task title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Prepare daily placement report"
            />
            <label>Description</label>
            <textarea
              rows="3"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
            <div className="form-grid">
              <div>
                <label>Assign to *</label>
                <select
                  required
                  value={form.assignedTo}
                  onChange={(e) =>
                    setForm({ ...form, assignedTo: e.target.value })
                  }
                >
                  <option value="">Select assignee</option>
                  {people.map((p) => (
                    <option value={p._id} key={p._id}>
                      {p.name} · {p.role}
                      {p.department ? ` · ${p.department}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Due date *</label>
                <input
                  required
                  type="date"
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm({ ...form, dueDate: e.target.value })
                  }
                />
              </div>
              <div>
                <label>Work date</label>
                <input
                  type="date"
                  value={form.workDate}
                  onChange={(e) =>
                    setForm({ ...form, workDate: e.target.value })
                  }
                />
              </div>
              <div>
                <label>Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({ ...form, priority: e.target.value })
                  }
                >
                  {["low", "medium", "high", "urgent"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
            </div>
            <label>Category</label>
            <input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShow(false)}
              >
                Cancel
              </button>
              <button className="primary">Assign task</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
