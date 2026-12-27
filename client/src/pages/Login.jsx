
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { LockKeyhole, Mail } from "lucide-react";

import Seo from "../components/Seo";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";

export default function Login() {
  const { user, login, busy } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");

  // Redirect logged-in users to their profile.
  if (user) {
    return <Navigate to="/profile" replace />;
  }

  // Handle login form submission.
  async function submit(e) {
    e.preventDefault();
    setError("");

    try {
      await login(form);
      navigate("/match/demo");
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <>
      <Seo title="Log in" path="/login" />

      <section className="auth-wrap">
        <div className="auth-card">
          <span className="eyebrow">WELCOME BACK, FAN</span>

          <h1>
            Back for the
            <br />
            <em>next over?</em>
          </h1>

          <p>
            Log in to predict, chat and make every ball count.
          </p>

          <form onSubmit={submit} className="auth-form">
            <label>Email address</label>

            <div className="input-icon">
              <Mail size={17} />

              <input
                type="email"
                required
                aria-label="Email address"
                autoComplete="email"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value,
                  })
                }
                placeholder="you@example.com"
              />
            </div>

            <label>Password</label>

            <div className="input-icon">
              <LockKeyhole size={17} />

              <input
                type="password"
                required
                aria-label="Password"
                autoComplete="current-password"
                value={form.password}
                onChange={(e) =>
                  setForm({
                    ...form,
                    password: e.target.value,
                  })
                }
                placeholder="Your password"
              />
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="button button-primary full"
              disabled={busy}
            >
              {busy ? "Logging in…" : "Log in to Krikbuzz"}
            </button>
          </form>

          <p className="auth-switch">
            New to the stands?{" "}
            <Link to="/signup">Create an account</Link>
          </p>
        </div>
      </section>
    </>
  );
}
