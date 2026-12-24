import React,{ useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  AlertTriangle,
  ListTodo,
  Users,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
export default function Dashboard() {
  const [stats, setStats] = useState(null),
    [tasks, setTasks] = useState([]);
  const { user } = useAuth();
  useEffect(() => {
    api
      .get("/reports/dashboard")
      .then((r) => setStats(r.data.stats))
      .catch(() => {});
    api
      .get("/tasks")
      .then((r) => setTasks(r.data.tasks.slice(0, 6)))
      .catch(() => {});
  }, []);
  const cards = [
    ["Total tasks", stats?.total ?? "—", ListTodo, "purple"],
    ["Completed", stats?.completed ?? "—", CheckCircle2, "green"],
    ["In progress", stats?.inProgress ?? "—", Clock3, "blue"],
    ["Overdue", stats?.overdue ?? "—", AlertTriangle, "orange"],
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Good day, {user.name.split(" ")[0]} 👋</h1>
          <p className="muted">
            Here’s what’s happening with your team's work today.
          </p>
        </div>
        <Link className="primary link-button" to="/tasks">
          View tasks <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="stats-grid">
        {cards.map(([label, value, Icon, color]) => (
          <div className="stat-card" key={label}>
            <div className={`stat-icon ${color}`}>
              <Icon size={20} />
            </div>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h2>Recent tasks</h2>
              <p className="muted">Latest task activity</p>
            </div>
            <Link to="/tasks" className="text-link">
              View all →
            </Link>
          </div>
          <TaskRows tasks={tasks} />
        </div>
        <div className="panel summary-panel">
          <h2>Task summary</h2>
          <p className="muted">Current workload breakdown</p>
          {[
            ["To do", stats?.todo, "#8b91a5"],
            ["In progress", stats?.inProgress, "#3978df"],
            ["In review", stats?.review, "#9b65d5"],
            ["Completed", stats?.completed, "#16a36a"],
            ["Blocked", stats?.blocked, "#e59a35"],
          ].map(([label, value, color]) => (
            <div className="summary-row" key={label}>
              <div>
                <span>{label}</span>
                <b>{value ?? "—"}</b>
              </div>
              <div className="bar">
                <i
                  style={{
                    width: `${stats?.total ? (value / stats.total) * 100 : 0}%`,
                    background: color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
export function TaskRows({ tasks }) {
  return (
    <div className="task-list">
      {tasks.length === 0 ? (
        <div className="empty">
          No tasks yet. Create your first task from Task Board.
        </div>
      ) : (
        tasks.map((t) => (
          <div className="task-row" key={t._id}>
            <div className="task-check">
              <CheckCircle2 size={18} />
            </div>
            <div className="task-info">
              <b>{t.title}</b>
              <small>
                {t.assignedTo?.name || "Unassigned"} · Due{" "}
                {new Date(t.dueDate).toLocaleDateString()}
              </small>
            </div>
            <span className={`status ${t.status}`}>
              {t.status.replace("_", " ")}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
