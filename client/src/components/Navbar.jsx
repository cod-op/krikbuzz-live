
import { useState } from "react";
import {
  Activity,
  CircleUserRound,
  LogOut,
  Menu,
  Trophy,
} from "lucide-react";

import { Link, NavLink } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

export default function Navbar() {
  const { user, logout } = useAuth();

  const [open, setOpen] = useState(false);

  return (
    <header className="topbar">
      <div className="nav-inner">
        {/* Brand Logo */}
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Activity size={19} />
          </span>

          <span>
            KRIKBUZZ
            <span className="brand-live">LIVE</span>
          </span>
        </Link>

        {/* Mobile Menu Toggle */}
        <button
          className="mobile-menu icon-btn"
          aria-label="Toggle navigation"
          onClick={() => setOpen(!open)}
        >
          <Menu size={20} />
        </button>

        {/* Navigation Links */}
        <nav
          className={`nav-links ${open ? "nav-open" : ""}`}
          aria-label="Main navigation"
        >
          <NavLink
            to="/"
            onClick={() => setOpen(false)}
          >
            Discover
          </NavLink>

          <NavLink
            to="/match/demo"
            onClick={() => setOpen(false)}
          >
            <span className="nav-live-dot" />
            Live match
          </NavLink>

          {/* Authenticated User Navigation */}
          {user ? (
            <>
              <NavLink
                to="/profile"
                onClick={() => setOpen(false)}
              >
                <CircleUserRound size={15} />
                Profile
              </NavLink>

              <button
                className="nav-action"
                onClick={logout}
              >
                <LogOut size={15} />
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                onClick={() => setOpen(false)}
              >
                Log in
              </NavLink>

              <Link
                className="nav-cta"
                to="/signup"
                onClick={() => setOpen(false)}
              >
                Join the fans
                <Trophy size={14} />
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
