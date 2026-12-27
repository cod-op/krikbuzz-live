
import {
  ArrowUpRight,
  ChevronRight,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";

import Seo from "../components/Seo";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

import { matchService } from "../services/matchService";
import { DEMO_MATCH_ID } from "../utils/constants";
import {
  currentInnings,
  formatOvers,
} from "../utils/formatOvers";

import useWebSocket from "../hooks/useWebSocket";

export default function Home() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load matches from backend
  async function load() {
    setLoading(true);
    setError("");

    try {
      setMatches(await matchService.getMatches());
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          "Could not reach the match server. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  // Fetch matches when component mounts
  useEffect(() => {
    load();
  }, []);

  // Handle incoming live WebSocket events
  const onLiveEvent = useCallback((event) => {
    if (event.type !== "ball" || !event.scoreboard) {
      return;
    }

    setMatches((current) =>
      current.map((match) => {
        if (match.matchId !== DEMO_MATCH_ID) {
          return match;
        }

        const innings = [...(match.innings || [])];

        // Update innings data
        for (const updated of event.scoreboard.innings || []) {
          const index = innings.findIndex(
            (item) =>
              item.inningsNumber === updated.inningsNumber
          );

          if (index === -1) {
            innings.push(updated);
          } else {
            innings[index] = {
              ...innings[index],
              ...updated,
            };
          }
        }

        return {
          ...match,
          ...event.scoreboard,
          innings,
          lastBallSeq: Math.max(
            match.lastBallSeq || 0,
            event.seq || 0
          ),
        };
      })
    );
  }, []);

  // Find demo match or first available match
  const demo =
    matches.find((m) => m.matchId === DEMO_MATCH_ID) ||
    matches[0];

  // Establish WebSocket connection for demo match
  useWebSocket(
    demo?.matchId === DEMO_MATCH_ID ? DEMO_MATCH_ID : null,
    demo?.lastBallSeq || 0,
    onLiveEvent
  );

  // Get current innings information
  const inn = currentInnings(demo);

  return (
    <>
      {/* SEO Metadata */}
      <Seo
        title="Live Cricket Scores & Match Centre"
        path="/"
        description="Follow Krikbuzz Live for live cricket scores, ball-by-ball updates, predictions, leaderboard and fan chat."
      />

      {/* Hero Section */}
      <section className="home-hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span className="live-dot" />
            THE GAME, AS IT HAPPENS
          </span>

          <h1>
            Cricket is better
            <br />
            when we're <em>in it.</em>
          </h1>

          <p>
            Every delivery. Every prediction. Every fan.
            Your front-row seat to the live game.
          </p>

          <div className="hero-actions">
            <Link
              to={`/match/${demo?.matchId || DEMO_MATCH_ID}`}
              className="button button-primary"
            >
              Enter match centre
              <ArrowUpRight size={17} />
            </Link>

            <span className="hero-proof">
              <ShieldCheck size={15} />
              Built for fans, live
            </span>
          </div>
        </div>

        {/* Hero Artwork */}
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />

          <div className="cricket-ball">
            <span />
          </div>

          {/* Floating Live Score Card */}
          <div className="hero-float-card">
            <span className="live-pill">
              <i />
              LIVE
            </span>

            <strong>
              {inn ? `${inn.runs}/${inn.wickets}` : "LIVE"}
            </strong>

            <small>
              {inn
                ? `${formatOvers(inn.legalBalls)} overs`
                : "Demo match"}
            </small>
          </div>

          <div className="hero-stamp">
            PLAY
            <br />
            LOUD.
          </div>
        </div>
      </section>

      {/* Match Section Heading */}
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            MATCH DAY, EVERY DAY
          </span>

          <h2>On the boundary</h2>
        </div>

        <span className="section-side">
          <Radio size={15} />
          Live match centre
        </span>
      </div>

      {/* Match Loading, Error and Data States */}
      {loading ? (
        <Loading label="Finding live matches…" />
      ) : error ? (
        <ErrorMessage
          message={error}
          onRetry={load}
        />
      ) : matches.length ? (
        <div className="match-grid">
          {matches.map((m) => {
            const i = currentInnings(m);

            return (
              <Link
                to={`/match/${m.matchId}`}
                className="match-card"
                key={m.matchId}
              >
                {/* Match Card Header */}
                <div className="match-card-top">
                  <span
                    className={
                      m.status === "live"
                        ? "live-pill"
                        : "status-pill"
                    }
                  >
                    {m.status === "live" && <i />}
                    {m.status || "Match"}
                  </span>

                  <span>{m.format || "T20"}</span>
                </div>

                {/* Match Title */}
                <h3>{m.title}</h3>

                {/* Teams Information */}
                <div className="teams-line">
                  <div>
                    <b>
                      {m.teamA?.shortName ||
                        m.teamA?.name ||
                        "TEAM A"}
                    </b>

                    <span>
                      {m.teamA?.name || "Home"}
                    </span>
                  </div>

                  <strong>VS</strong>

                  <div>
                    <b>
                      {m.teamB?.shortName ||
                        m.teamB?.name ||
                        "TEAM B"}
                    </b>

                    <span>
                      {m.teamB?.name || "Away"}
                    </span>
                  </div>
                </div>

                {/* Match Score and Navigation */}
                <div className="match-card-bottom">
                  <span>
                    {i
                      ? `${i.battingTeam}: ${i.runs}/${i.wickets} · ${formatOvers(i.legalBalls)} ov`
                      : m.venue || "Match centre"}
                  </span>

                  <ChevronRight size={18} />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        /* Empty Match State */
        <div className="empty-feature">
          <Trophy size={24} />

          <h3>The pitch is ready.</h3>

          <p>
            No matches are listed yet. Open the always-live
            demo match to explore Krikbuzz.
          </p>

          <Link
            className="button button-primary"
            to={`/match/${DEMO_MATCH_ID}`}
          >
            Open demo match
            <ArrowUpRight size={16} />
          </Link>
        </div>
      )}

      {/* Features Section */}
      <section className="feature-strip">
        <div>
          <Radio />
          <strong>Live, not late</strong>
          <span>
            Ball-by-ball updates over WebSocket.
          </span>
        </div>

        <div>
          <Trophy />
          <strong>Play the prediction game</strong>
          <span>
            Call the next over and climb the board.
          </span>
        </div>

        <div>
          <Sparkles />
          <strong>Smarter match days</strong>
          <span>
            AI commentary and data-grounded answers.
          </span>
        </div>
      </section>
    </>
  );
}
