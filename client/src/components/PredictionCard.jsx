
import { useEffect, useState } from "react";
import { LockKeyhole, Target } from "lucide-react";

import { PREDICTION_BUCKETS } from "../utils/constants";
import { submitPrediction } from "../services/predictionService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";

export default function PredictionCard({ match, onSubmitted }) {
  const { user } = useAuth();

  const [bucket, setBucket] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Get the active prediction window from the server
  const win = match?.predictionWindow;
  const over = win?.over ?? 0;

  // Generate a unique key for the current innings and over
  const key = win ? `${win.innings}:${win.over}` : "";

  const [sentKey, setSentKey] = useState("");

  // Reset selection and message when the prediction window changes
  useEffect(() => {
    setBucket("");
    setMessage("");
  }, [key]);

  // Check whether the user has already submitted a prediction
  const sent = !!key && sentKey === `${user?.id}:${key}`;

  // Lock predictions when the match is not live or submission is complete
  const locked = match?.status !== "live" || !win || sent;

  // Submit prediction
  async function submit() {
    if (!user) {
      setMessage("Log in to make your prediction.");
      return;
    }

    if (!bucket) return;

    setBusy(true);
    setMessage("");

    try {
      await submitPrediction(
        match.matchId || "demo",
        {
          innings: win.innings,
          over,
          bucket,
        }
      );

      setSentKey(`${user.id}:${key}`);
      setMessage("Prediction saved. Good luck!");

      onSubmitted?.();
    } catch (e) {
      setMessage(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      {/* Panel Header */}
      <div className="panel-heading">
        <div>
          <span className="eyebrow">MAKE YOUR CALL</span>

          <h2>
            <Target size={18} />
            Over prediction
          </h2>
        </div>

        <span className="points-tag">
          +10 PTS
        </span>
      </div>

      {/* Prediction Question */}
      <p className="panel-description">
        How many runs will come in over {over + 1}
        {win && win.innings !== match.currentInnings
          ? " of the next innings"
          : ""}?
      </p>

      {/* Prediction Options */}
      <div className="bucket-grid">
        {PREDICTION_BUCKETS.map((b) => (
          <button
            key={b}
            className={`bucket ${
              bucket === b ? "selected" : ""
            }`}
            aria-pressed={bucket === b}
            onClick={() => setBucket(b)}
            disabled={locked || busy}
          >
            {b}
            <small>runs</small>
          </button>
        ))}
      </div>

      {/* Submit Prediction Button */}
      <button
        className="button button-primary full"
        disabled={!bucket || locked || busy}
        onClick={submit}
      >
        {busy ? (
          "Submitting…"
        ) : locked ? (
          <>
            <LockKeyhole size={15} />
            {sent ? "Prediction saved" : "Predictions locked"}
          </>
        ) : (
          "Lock my prediction"
        )}
      </button>

      {/* Submission Status */}
      {message && (
        <p className="form-note" role="status">
          {message}
        </p>
      )}

      {/* Points Information */}
      <p className="tiny-note">
        10 points for the exact bucket · 3 for the adjacent bucket
      </p>
    </section>
  );
}
