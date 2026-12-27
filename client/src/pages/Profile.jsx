
import { Award, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";

import Seo from "../components/Seo";
import { useAuth } from "../hooks/useAuth";

export default function Profile() {
  const { user, logout } = useAuth();

  return (
    <>
      <Seo title="Your fan profile" path="/profile" />

      <section className="profile-card">
        <div className="profile-avatar">
          <UserRound size={32} />
        </div>

        <span className="eyebrow">YOUR KRikbuzz ID</span>

        <h1>{user?.name}</h1>
        <p>{user?.email}</p>

        <div className="profile-meta">
          <span>
            <ShieldCheck size={16} />
            {user?.role || "fan"}
          </span>

          <span>
            <Award size={16} />
            {user?.role === "admin" ? "Admin account" : "Fan account"}
          </span>
        </div>

        <div className="profile-actions">
          <Link className="button button-primary" to="/match/demo">
            Back to match centre
          </Link>

          <button
            className="button button-secondary"
            onClick={logout}
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </section>
    </>
  );
}
