
import { useCallback, useState } from "react";
import { ArrowLeft, Play, Radio } from "lucide-react";

import { Link, useParams } from "react-router-dom";

// Components
import Seo from "../components/Seo";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import Scoreboard from "../components/Scoreboard";
import BallFeed from "../components/BallFeed";
import PredictionCard from "../components/PredictionCard";
import Leaderboard from "../components/Leaderboard";
import FanChat from "../components/FanChat";
import Commentary from "../components/Commentary";
import AskMatch from "../components/AskMatch";
import WicketAlerts from "../components/WicketAlerts";

// Hooks
import { useAuth } from "../hooks/useAuth";
import useMatch from "../hooks/useMatch";
import useWebSocket from "../hooks/useWebSocket";

// Services
import { getErrorMessage } from "../services/api";
import { matchService } from "../services/matchService";

export default function Match() {
  const { id } = useParams();

  const {
    match,
    balls,
    addBall,
    setMatch,
    updateCommentary,
    loading,
    error,
    refresh,
  } = useMatch(id);

  const { user } = useAuth();

  // Component states
  const [leaderRefresh, setLeaderRefresh] = useState(0);
  const [incomingChat, setIncomingChat] = useState(null);
  const [summary, setSummary] = useState(null);

  const [simulationBusy, setSimulationBusy] = useState(false);
  const [simulationMessage, setSimulationMessage] = useState("");
  const [simulationError, setSimulationError] = useState("");

  // Handle incoming WebSocket events
  const onEvent = useCallback(
    (event) => {
      if (event.type === "ball") {
        addBall(event);
      }

      if (event.type === "commentary") {
        updateCommentary(event);
      }

      if (event.type === "inningsSummary") {
        setSummary(event);
      }

      if (event.type === "chat") {
        setIncomingChat(event.chat);
      }

      if (event.type === "overCompleted") {
        setLeaderRefresh((value) => value + 1);
      }

      // Handle new innings
      if (event.type === "inningsStarted") {
        setMatch((current) => {
          if (!current) return current;

          const innings = current.innings.map((item) => ({
            ...item,
            status: "completed",
          }));

          innings.push({
            inningsNumber: event.innings,
            battingTeam: event.battingTeam,
            bowlingTeam: event.bowlingTeam,
            runs: 0,
            wickets: 0,
            legalBalls: 0,
            extras: 0,
            striker: "",
            nonStriker: "",
            currentBowler: "",
            status: "live",
          });

          return {
            ...current,
            innings,
            currentInnings: event.innings,
            status: "live",
          };
        });
      }
    },
    [addBall, setMatch, updateCommentary]
  );

  // Simulate the next delivery (Admin only)
  async function simulateNextBall() {
    setSimulationBusy(true);
    setSimulationMessage("");
    setSimulationError("");

    try {
      addBall(await matchService.simulateMatch(id));

      setSimulationMessage(
        "Delivery simulated. Score updated."
      );
    } catch (e) {
      setSimulationError(getErrorMessage(e));
    } finally {
      setSimulationBusy(false);
    }
  }

  // Calculate the latest ball sequence number
  const initialSeq = balls.reduce(
    (max, ball) => Math.max(max, ball.seq || 0),
    0
  );

  // Establish WebSocket connection
  const { status, lastSeq } = useWebSocket(
    match ? id : null,
    initialSeq,
    onEvent
  );

  // Get the latest innings summary
  const lastSummary =
    summary ||
    [...(match?.innings || [])]
      .reverse()
      .find((i) => i.summary)?.summary;

  // Loading State
  if (loading) {
    return (
      <>
        <Seo
          title="Live Cricket Match Centre"
          path={`/match/${id}`}
        />
        <Loading />
      </>
    );
  }

  // Error State
  if (error) {
    return (
      <>
        <Seo
          title="Match Centre"
          path={`/match/${id}`}
        />
        <ErrorMessage
          message={error}
          onRetry={refresh}
        />
      </>
    );
  }

  // Match Not Found
  if (!match) {
    return (
      <ErrorMessage
        message="This match could not be found."
        onRetry={refresh}
      />
    );
  }

  return (
    <>
      {/* SEO Metadata */}
      <Seo
        title={`${match.title || "Live Match"} — Live Score`}
        path={`/match/${id}`}
        description={`Live cricket score, ball-by-ball commentary, predictions and fan chat for ${
          match.title || "the match"
        }.`}
      />

      {/* Back Navigation */}
      <div className="match-back">
        <Link to="/">
          <ArrowLeft size={15} />
          All matches
        </Link>

        <span>
          <Radio size={14} />
          MATCH CENTRE
          <b>·</b> #{lastSeq}
        </span>
      </div>

      {/* Live Scoreboard */}
      <Scoreboard
        match={match}
        connection={status}
      />

      {/* Admin Match Simulation */}
      {user?.role === "admin" &&
        match.matchId === "demo" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">
                  ADMIN CONTROL
                </span>

                <h2>
                  <Play size={18} />
                  Manual match simulation
                </h2>
              </div>

              <button
                className="button button-primary"
                onClick={simulateNextBall}
                disabled={
                  simulationBusy || match.status !== "live"
                }
              >
                <Play size={15} />

                {simulationBusy
                  ? "Simulating…"
                  : "Simulate next ball"}
              </button>
            </div>

            {simulationMessage && (
              <p className="form-note" role="status">
                {simulationMessage}
              </p>
            )}

            {simulationError && (
              <p className="form-note" role="alert">
                {simulationError}
              </p>
            )}
          </section>
        )}

      {/* Main Match Layout */}
      <div className="match-layout">
        {/* Main Content Column */}
        <div className="match-main-column">
          <Commentary balls={balls} />

          {/* Innings Summary */}
          {lastSummary && (
            <section
              className="panel"
              aria-live="polite"
            >
              <div className="panel-heading">
                <h2>Innings summary</h2>
              </div>

              <p className="panel-description">
                {lastSummary.text}
              </p>

              <ul className="panel-description">
                {lastSummary.highlights?.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </section>
          )}

          <BallFeed balls={balls} />

          {/* Fan Chat */}
          <FanChat
            matchId={id}
            incomingChat={incomingChat}
            connection={status}
          />
        </div>

        {/* Sidebar */}
        <aside className="match-side-column">
          <PredictionCard
            match={match}
            onSubmitted={() =>
              setLeaderRefresh((v) => v + 1)
            }
          />

          <Leaderboard
            matchId={id}
            refreshKey={leaderRefresh}
          />

          <AskMatch matchId={id} />

          <WicketAlerts />
        </aside>
      </div>
    </>
  );
}
