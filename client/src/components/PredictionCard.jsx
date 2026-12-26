import { useEffect, useState } from "react";
import { LockKeyhole, Target } from "lucide-react";
import { PREDICTION_BUCKETS } from "../utils/constants";
import { submitPrediction } from "../services/predictionService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
export default function PredictionCard({ match, onSubmitted }) {
  const { user } = useAuth(); const [bucket, setBucket] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  const win = match?.predictionWindow; // the server says which over is open
  const over = win?.over ?? 0;
  const key = win ? `${win.innings}:${win.over}` : "";
  const [sentKey, setSentKey] = useState("");
  useEffect(() => { setBucket(""); setMessage(""); }, [key]);
  const sent = !!key && sentKey === `${user?.id}:${key}`;
  const locked = match?.status !== "live" || !win || sent;
  async function submit() {
    if (!user) { setMessage("Log in to make your prediction."); return; }
    if (!bucket) return;
    setBusy(true); setMessage("");
    try { await submitPrediction(match.matchId || "demo", { innings: win.innings, over, bucket }); setSentKey(`${user.id}:${key}`); setMessage("Prediction saved. Good luck!"); onSubmitted?.(); }
    catch (e) { setMessage(getErrorMessage(e)); }
    finally { setBusy(false); }
  }
  return <section className="panel"><div className="panel-heading"><div><span className="eyebrow">MAKE YOUR CALL</span><h2><Target size={18}/> Over prediction</h2></div><span className="points-tag">+10 PTS</span></div><p className="panel-description">How many runs will come in over {over + 1}{win && win.innings !== match.currentInnings ? " of the next innings" : ""}?</p><div className="bucket-grid">{PREDICTION_BUCKETS.map(b => <button key={b} className={`bucket ${bucket === b ? "selected" : ""}`} aria-pressed={bucket === b} onClick={() => setBucket(b)} disabled={locked || busy}>{b}<small>runs</small></button>)}</div><button className="button button-primary full" disabled={!bucket || locked || busy} onClick={submit}>{busy ? "Submitting…" : locked ? <><LockKeyhole size={15}/> {sent ? "Prediction saved" : "Predictions locked"}</> : "Lock my prediction"}</button>{message && <p className="form-note" role="status">{message}</p>}<p className="tiny-note">10 points for the exact bucket · 3 for the adjacent bucket</p></section>;
}
