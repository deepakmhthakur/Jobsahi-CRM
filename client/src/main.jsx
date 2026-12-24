import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Daily from "./pages/Daily";
import Team from "./pages/Team";
import Performance from "./pages/Performance";
import "./style.css";
function Guard({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading workspace...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <Guard>
                <Layout />
              </Guard>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="daily" element={<Daily />} />
            <Route
              path="team"
              element={
                <Guard roles={["admin", "manager"]}>
                  <Team />
                </Guard>
              }
            />
            <Route
              path="performance"
              element={
                <Guard roles={["admin", "manager"]}>
                  <Performance />
                </Guard>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
