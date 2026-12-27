
import { useEffect, useState } from "react";
import { Medal } from "lucide-react";

import { matchService } from "../services/matchService";

export default function Leaderboard({ matchId, refreshKey = 0 }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  // Fetch leaderboard data
  useEffect(() => {
    let active = true;

    matchService
      .getLeaderboard(matchId)
      .then((data) => {
        if (active) {
          setRows(data);
          setError("");
        }
      })
      .catch(() => {
        if (active) {
          setError("Leaderboard is temporarily unavailable.");
        }
      });

    // Cleanup function
    return () => {
      active = false;
    };
  }, [matchId, refreshKey]);

  return (
    <section className="panel">
      {/* Panel Header */}
      <div className="panel-heading">
        <div>
          <span className="eyebrow">FAN POWER</span>

          <h2>
            <Medal size={18} />
            Leaderboard
          </h2>
        </div>

        <span className="subtle">
          Top predictors
        </span>
      </div>

      {/* Leaderboard Content */}
      {error ? (
        <div className="empty-inline">
          {error}
        </div>
      ) : rows.length ? (
        <div className="leader-list">
          {rows.slice(0, 6).map((r, i) => (
            <div
              className="leader-row"
              key={r.userId || i}
            >
              {/* Player Rank */}
              <span className={`rank rank-${i + 1}`}>
                {r.rank || i + 1}
              </span>

              {/* Player Name */}
              <span className="leader-name">
                {r.name}
              </span>

              {/* Prediction Points */}
              <strong>
                {r.points} <small>pts</small>
              </strong>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-inline">
          No scored predictions yet. Be the first fan on the board.
        </div>
      )}
    </section>
  );
}
