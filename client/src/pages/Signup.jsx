
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";

import Seo from "../components/Seo";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";

export default function Signup() {
  const { user, signup, busy } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");

  // Redirect logged-in users to their profile.
  if (user) {
    return <Navigate to="/profile" replace />;
  }

  // Handle signup form submission.
  async function submit(e) {
    e.preventDefault();
    setError("");

    try {
      await signup(form);
      navigate("/match/demo");
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <>
      {/* SEO Metadata */}
      <Seo
        title="Create your fan account"
        path="/signup"
      />

      <section className="auth-wrap">
        <div className="auth-card">
          <span className="eyebrow">
            TAKE YOUR PLACE
          </span>

          <h1>
            Join the
            <br />
            <em>fan side.</em>
          </h1>

          <p>
            Create your account. The next big moment is one ball away.
          </p>

          {/* Signup Form */}
          <form
            onSubmit={submit}
            className="auth-form"
          >
            {/* Name Field */}
            <label>Your name</label>

            <div className="input-icon">
              <UserRound size={17} />

              <input
                required
                minLength="2"
                aria-label="Your name"
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                }
                placeholder="How fans know you"
              />
            </div>

            {/* Email Field */}
            <label>Email address</label>

            <div className="input-icon">
              <Mail size={17} />

              <input
                type="email"
                required
                aria-label="Email address"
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

            {/* Password Field */}
            <label>
              Password <small>8 characters minimum</small>
            </label>

            <div className="input-icon">
              <LockKeyhole size={17} />

              <input
                type="password"
                required
                aria-label="Password"
                minLength="8"
                value={form.password}
                onChange={(e) =>
                  setForm({
                    ...form,
                    password: e.target.value,
                  })
                }
                placeholder="Create a strong password"
              />
            </div>

            {/* Error Message */}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            {/* Submit Button */}
            <button
              className="button button-primary full"
              disabled={busy}
            >
              {busy
                ? "Creating account…"
                : "Create fan account"}
            </button>
          </form>

          {/* Login Navigation */}
          <p className="auth-switch">
            Already in the game?{" "}
            <Link to="/login">Log in</Link>
          </p>
        </div>
      </section>
    </>
  );
}
