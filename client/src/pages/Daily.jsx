import React, { useEffect, useState } from "react";
import { ClipboardList, Plus } from "lucide-react";
import api from "../api";
export default function Daily() {
  const [logs, setLogs] = useState([]),
    [tasks, setTasks] = useState([]),
    [form, setForm] = useState({ task: "", note: "", hours: 1, progress: 0 }),
    [msg, setMsg] = useState("");
  const load = () => {
    api.get("/reports/daily").then((r) => setLogs(r.data.logs));
    api
      .get("/tasks")
      .then((r) =>
        setTasks(r.data.tasks.filter((t) => t.status !== "completed")),
      );
  };
  useEffect(load, []);
  async function submit(e) {
    e.preventDefault();
    setMsg("");
    try {
      await api.post(`/tasks/${form.task}/logs`, {
        note: form.note,
        hours: Number(form.hours),
        progress: Number(form.progress),
      });
      setForm({ ...form, note: "" });
      setMsg("Daily work update submitted.");
      load();
    } catch (e) {
      setMsg(e.response?.data?.message || "Could not submit update");
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">DAILY REPORTING</p>
          <h1>Daily work log</h1>
          <p className="muted">
            Record the work completed and progress made today.
          </p>
        </div>
      </div>
      <div className="dashboard-grid daily-grid">
        <form className="panel log-form" onSubmit={submit}>
          <div className="panel-head">
            <div>
              <h2>Submit work update</h2>
              <p className="muted">Add a note against an assigned task.</p>
            </div>
            <ClipboardList size={22} />
          </div>
          {msg && <div className="success">{msg}</div>}
          <label>Task *</label>
          <select
            required
            value={form.task}
            onChange={(e) => setForm({ ...form, task: e.target.value })}
          >
            <option value="">Select task</option>
            {tasks.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title}
              </option>
            ))}
          </select>
          <label>Work completed *</label>
          <textarea
            required
            rows="4"
            placeholder="Describe what you worked on today..."
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
          <div className="form-grid">
            <div>
              <label>Hours spent</label>
              <input
                type="number"
                min="0"
                max="24"
                step="0.5"
                value={form.hours}
                onChange={(e) => setForm({ ...form, hours: e.target.value })}
              />
            </div>
            <div>
              <label>Progress (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: e.target.value })}
              />
            </div>
          </div>
          <button className="primary">
            <Plus size={16} /> Submit update
          </button>
        </form>
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Today's activity</h2>
              <p className="muted">Recent submitted work notes</p>
            </div>
          </div>
          {logs.length === 0 ? (
            <div className="empty">No work updates submitted today.</div>
          ) : (
            logs.map((l) => (
              <div className="log-item" key={l._id}>
                <div className="avatar">{l.user?.name?.[0]}</div>
                <div>
                  <b>{l.task?.title || "Task"}</b>
                  <p>{l.note}</p>
                  <small>
                    {l.user?.name} · {l.hours}h ·{" "}
                    {new Date(l.createdAt).toLocaleTimeString()}
                  </small>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
