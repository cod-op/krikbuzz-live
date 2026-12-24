import { Radio } from "lucide-react";
import { currentInnings, formatOvers, runRate } from "../utils/formatOvers";
export default function Scoreboard({ match, connection }) {
  const inn = currentInnings(match);
  const team = inn?.battingTeam || match?.teamA?.name || "Batting team";
  const connectionLabel = connection === "LIVE" ? "LIVE" : connection || "OFFLINE";
  return <section className="score-hero">
    <div className="score-topline"><span className="live-pill"><i aria-hidden="true"/> {match?.status === "live" ? "LIVE MATCH" : (match?.status || "MATCH CENTRE").toUpperCase()}</span><span className={`connection ${connection === "LIVE" ? "connected" : ""}`} role="status" aria-live="polite"><Radio size={14}/>{connectionLabel}</span></div>
    <div className="score-main"><div><p className="eyebrow">{match?.title || "Krikbuzz demo match"}</p><h1>{team}</h1><p className="score-venue">{match?.venue || "Demo Cricket Stadium"} · {match?.format || "T20"}</p></div><div className="score-numbers"><strong>{inn?.runs ?? 0}<span>/</span>{inn?.wickets ?? 0}</strong><small>{formatOvers(inn?.legalBalls)} overs</small></div></div>
    <div className="score-stats"><div><span>RUN RATE</span><b>{runRate(inn?.runs, inn?.legalBalls)}</b></div><div><span>EXTRAS</span><b>{inn?.extras ?? 0}</b></div><div><span>LEGAL BALLS</span><b>{inn?.legalBalls ?? 0}</b></div><div><span>INNINGS</span><b>{match?.currentInnings || 1}</b></div></div>
    <div className="score-players" aria-label="Current players">
      <div><span>AT THE CREASE</span><strong>{inn?.striker || "Batter"} <i>*</i></strong><small>{inn?.nonStriker || "Awaiting partner"}</small></div>
      <div><span>ON THE ATTACK</span><strong>{inn?.currentBowler || "Bowler"}</strong></div>
    </div>
  </section>;
}
