
import { Radio } from "lucide-react";

import {
  currentInnings,
  formatOvers,
  runRate,
} from "../utils/formatOvers";

export default function Scoreboard({ match, connection }) {
  // Get current innings data
  const inn = currentInnings(match);

  // Get batting team name
  const team =
    inn?.battingTeam || match?.teamA?.name || "Batting team";

  // Determine WebSocket connection status
  const connectionLabel =
    connection === "LIVE" ? "LIVE" : connection || "OFFLINE";

  return (
    <section className="score-hero">
      {/* Scoreboard Topline */}
      <div className="score-topline">
        <span className="live-pill">
          <i aria-hidden="true" />

          {match?.status === "live"
            ? "LIVE MATCH"
            : (match?.status || "MATCH CENTRE").toUpperCase()}
        </span>

        <span
          className={`connection ${
            connection === "LIVE" ? "connected" : ""
          }`}
          role="status"
          aria-live="polite"
        >
          <Radio size={14} />
          {connectionLabel}
        </span>
      </div>

      {/* Main Score Section */}
      <div className="score-main">
        <div>
          <p className="eyebrow">
            {match?.title || "Krikbuzz demo match"}
          </p>

          <h1>{team}</h1>

          <p className="score-venue">
            {match?.venue || "Demo Cricket Stadium"}
            {" · "}
            {match?.format || "T20"}
          </p>
        </div>

        {/* Runs and Wickets */}
        <div className="score-numbers">
          <strong>
            {inn?.runs ?? 0}
            <span>/</span>
            {inn?.wickets ?? 0}
          </strong>

          <small>
            {formatOvers(inn?.legalBalls)} overs
          </small>
        </div>
      </div>

      {/* Match Statistics */}
      <div className="score-stats">
        <div>
          <span>RUN RATE</span>
          <b>{runRate(inn?.runs, inn?.legalBalls)}</b>
        </div>

        <div>
          <span>EXTRAS</span>
          <b>{inn?.extras ?? 0}</b>
        </div>

        <div>
          <span>LEGAL BALLS</span>
          <b>{inn?.legalBalls ?? 0}</b>
        </div>

        <div>
          <span>INNINGS</span>
          <b>{match?.currentInnings || 1}</b>
        </div>
      </div>

      {/* Current Players */}
      <div
        className="score-players"
        aria-label="Current players"
      >
        {/* Batting Players */}
        <div>
          <span>AT THE CREASE</span>

          <strong>
            {inn?.striker || "Batter"}
            <i>*</i>
          </strong>

          <small>
            {inn?.nonStriker || "Awaiting partner"}
          </small>
        </div>

        {/* Current Bowler */}
        <div>
          <span>ON THE ATTACK</span>

          <strong>
            {inn?.currentBowler || "Bowler"}
          </strong>
        </div>
      </div>
    </section>
  );
}
