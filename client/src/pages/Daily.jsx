import React, { useEffect, useState } from "react";
import { ClipboardList, Download, Plus } from "lucide-react";
import * as XLSX from "xlsx";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const safeExportValue = (value) => {
  const text = value ?? "";
  const stringValue = String(text);
  return /^[=+\-@]/.test(stringValue) ? `'${stringValue}` : stringValue;
};

export default function Daily() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const [logs, setLogs] = useState([]),
    [tasks, setTasks] = useState([]),
    [form, setForm] = useState({ task: "", note: "", hours: 1, progress: 0 }),
    [selectedDate, setSelectedDate] = useState(today),
    [msg, setMsg] = useState("");
  const load = () => {
    api
      .get("/reports/daily", { params: { date: selectedDate } })
      .then((r) => setLogs(r.data.logs));
    api
      .get("/tasks")
      .then((r) =>
        setTasks(r.data.tasks.filter((t) => t.status !== "completed")),
      );
  };
  useEffect(load, [selectedDate]);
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

  function exportLogs(format) {
    if (!logs.length) return;

    const rows = [
      [
        "Employee",
        "Department",
        "Role",
        "Task",
        "Status",
        "Priority",
        "Work completed",
        "Hours",
        "Progress (%)",
        "Submitted",
      ],
      ...logs.map((log) => [
        safeExportValue(log.user?.name || "Unknown employee"),
        safeExportValue(log.user?.department || "No department"),
        safeExportValue(log.user?.role || ""),
        safeExportValue(log.task?.title || "Task"),
        safeExportValue(log.task?.status?.replace("_", " ") || "unknown"),
        safeExportValue(log.task?.priority || ""),
        safeExportValue(log.note || ""),
        log.hours ?? 0,
        log.progress ?? 0,
        safeExportValue(
          log.createdAt ? new Date(log.createdAt).toLocaleString() : "",
        ),
      ]),
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Daily work log");

    const baseName = `daily-work-log-${selectedDate}`;
    XLSX.writeFile(workbook, `${baseName}.${format}`, {
      bookType: format,
      compression: format === "xlsx",
    });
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
        <div className="panel work-log-details">
          <div className="panel-head">
            <div>
              <h2>Work log details</h2>
              <p className="muted">
                {user.role === "admin"
                  ? "All employee work logs"
                  : user.role === "manager"
                    ? "Your team work logs"
                    : "Your work logs"}
              </p>
            </div>
            <div className="log-panel-actions">
              <input
                className="date-filter"
                type="date"
                value={selectedDate}
                max={today}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                aria-label="Work log date"
              />
              <button
                type="button"
                className="secondary export-button"
                disabled={!logs.length}
                onClick={() => exportLogs("xlsx")}
              >
                <Download size={15} /> Excel
              </button>
              <button
                type="button"
                className="secondary export-button"
                disabled={!logs.length}
                onClick={() => exportLogs("csv")}
              >
                <Download size={15} /> CSV
              </button>
            </div>
          </div>
          {logs.length === 0 ? (
            <div className="empty">No work updates submitted for this date.</div>
          ) : (
            logs.map((l) => (
              <div className="log-item" key={l._id}>
                <div className="log-person">
                  <div className="avatar">
                    {l.user?.profilePic ? (
                      <img
                        src={l.user.profilePic}
                        alt={`${l.user.name}'s profile`}
                      />
                    ) : (
                      l.user?.name?.[0]
                    )}
                  </div>
                  <div>
                    <b>{l.user?.name || "Unknown employee"}</b>
                    <small>{l.user?.department || "No department"}</small>
                  </div>
                </div>
                <div className="log-content">
                  <div className="log-title-row">
                    <b>{l.task?.title || "Task"}</b>
                    <span className={`status-pill ${l.task?.status || ""}`}>
                      {l.task?.status?.replace("_", " ") || "unknown"}
                    </span>
                  </div>
                  <p className="work-note">{l.note}</p>
                  <div className="log-meta">
                    <span><b>Hours:</b> {l.hours ?? 0}h</span>
                    <span><b>Progress:</b> {l.progress ?? 0}%</span>
                    <span><b>Priority:</b> {l.task?.priority || "—"}</span>
                    <span>
                      <b>Submitted:</b>{" "}
                      {new Date(l.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
