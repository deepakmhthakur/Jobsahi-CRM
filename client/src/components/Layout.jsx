import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ListTodo,
  Users,
  ChartNoAxesCombined,
  ClipboardList,
  LogOut,
  CheckSquare,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const links = [
    ["/", "Dashboard", LayoutDashboard],
    ["/tasks", "Task Board", ListTodo],
    ["/daily", "Daily Work Log", ClipboardList],
    ...(user.role !== "employee"
      ? [
          ["/team", "Team", Users],
          ["/performance", "Performance", ChartNoAxesCombined],
        ]
      : []),
  ];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">
            <CheckSquare size={22} />
          </span>
          <span>
            JobSahi<small>WORKSPACE CRM</small>
          </span>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {links.map(([to, label, Icon]) => (
            <NavLink
              end={to === "/"}
              key={to}
              to={to}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="user-mini">
            <div className="avatar">{user.name?.slice(0, 1).toUpperCase()}</div>
            <div>
              <b>{user.name}</b>
              <small>
                {user.role} · {user.department}
              </small>
            </div>
          </div>
          <button
            className="logout"
            onClick={() => {
              logout();
              nav("/login");
            }}
          >
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <span className="muted">Workspace / </span>
            <b>Daily Task CRM</b>
          </div>
          <div className="top-user">
            <span className="online-dot" />
            {user.name}
          </div>
        </header>
        <section className="content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
