import React,{ useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckSquare, LockKeyhole } from "lucide-react";
import { useAuth } from "../context/AuthContext";
export default function Login() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      nav("/");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to sign in");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-logo">
          <CheckSquare size={25} />
        </div>
        <h1>Welcome back</h1>
        <p>Sign in to your JobSahi workspace.</p>
        {error && <div className="error">{error}</div>}
        <label>Email address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button className="primary full" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"} <LockKeyhole size={16} />
        </button>
        {/* <small className="hint">
          First-time setup: create the admin account using the seed script in
          the README.
        </small> */}
      </form>
    </div>
  );
}
