import React, { useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ListTodo,
  Users,
  ChartNoAxesCombined,
  ClipboardList,
  LogOut,
  CheckSquare,
  KeyRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api";
export default function Layout() {
  const { user, logout, updateUser } = useAuth();
  const nav = useNavigate();
  const pictureInput = useRef(null);
  const [pictureError, setPictureError] = useState("");
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  async function changePassword(e) {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");
    try {
      await api.patch("/auth/change-password", passwordForm);
      setPasswordSuccess("Password changed successfully");
      setPasswordForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setPasswordError(
        err.response?.data?.message || "Unable to change password",
      );
    }
  }
  async function updateProfilePicture(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPictureError("");
    setUploadingPicture(true);
    try {
      const formData = new FormData();
      formData.append("profilePic", file);
      const { data } = await api.patch("/auth/profile-picture", formData);
      updateUser(data.user);
    } catch (err) {
      setPictureError(
        err.response?.data?.message || "Unable to update profile picture",
      );
    } finally {
      setUploadingPicture(false);
      e.target.value = "";
    }
  }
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
            <button
              type="button"
              className="avatar avatar-button"
              onClick={() => pictureInput.current?.click()}
              disabled={uploadingPicture}
              title="Change profile picture"
            >
              {user.profilePic ? (
                <img src={user.profilePic} alt={`${user.name}'s profile`} />
              ) : (
                user.name?.slice(0, 1).toUpperCase()
              )}
            </button>
            <input
              ref={pictureInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={updateProfilePicture}
              hidden
            />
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
          <button
            className="logout"
            type="button"
            onClick={() => {
              setPasswordError("");
              setPasswordSuccess("");
              setShowPassword(true);
            }}
          >
            <KeyRound size={17} /> Change password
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
            {user.profilePic && (
              <img
                className="top-avatar"
                src={user.profilePic}
                alt={`${user.name}'s profile`}
              />
            )}
            {user.name}
          </div>
        </header>
        <section className="content">
          <Outlet />
        </section>
      </main>
      {pictureError && (
        <div className="picture-error" role="alert">
          {pictureError}
        </div>
      )}
      {showPassword && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={changePassword}>
            <div className="modal-head">
              <h2>Change password</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowPassword(false)}
              >
                ×
              </button>
            </div>
            {passwordError && <div className="error">{passwordError}</div>}
            {passwordSuccess && (
              <div className="success">{passwordSuccess}</div>
            )}
            <label>Current password *</label>
            <input
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  currentPassword: e.target.value,
                })
              }
            />
            <label>New password * (min. 8 characters)</label>
            <input
              type="password"
              minLength="8"
              required
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  newPassword: e.target.value,
                })
              }
            />
            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setShowPassword(false)}
              >
                Cancel
              </button>
              <button className="primary">Change password</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
