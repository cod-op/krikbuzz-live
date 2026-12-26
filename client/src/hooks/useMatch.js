import { useCallback, useEffect, useState } from "react";
import { matchService } from "../services/matchService";
import { getErrorMessage } from "../services/api";
export default function useMatch(matchId) {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const key = `krikbuzz_match_${matchId}`;
    try {
      setError("");
      const nextMatch = await matchService.getMatch(matchId);
      // Only the recent balls: the demo loops forever, so full history is huge.
      const nextBalls = await matchService.getBalls(matchId, Math.max(0, (nextMatch.lastBallSeq || 0) - 36));
      setMatch(nextMatch); setBalls(nextBalls);
    } catch (e) {
      // Offline: show the last saved scorecard. The socket replays what was missed.
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved) { setMatch(saved.match); setBalls(saved.balls); }
      else setError(getErrorMessage(e));
    } finally { setLoading(false); }
  }, [matchId]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (match?.matchId === matchId) localStorage.setItem(`krikbuzz_match_${matchId}`, JSON.stringify({ match, balls: balls.slice(-36) }));
  }, [matchId, match, balls]);
  const addBall = useCallback((event) => {
    const ball = event.ball || event;
    if (!Number.isSafeInteger(ball.seq)) return;
    setBalls((old) => old.some((item) => item.seq === ball.seq)
      ? old
      : [...old, ball].sort((a, b) => a.seq - b.seq).slice(-60));
    setMatch((old) => {
      if (!old) return old;
      const scoreboard = event.scoreboard;
      return scoreboard
        ? {
            ...old,
            ...scoreboard,
            lastBallSeq: Math.max(old.lastBallSeq || 0, event.seq || ball.seq),
          }
        : {
            ...old,
            lastBallSeq: Math.max(old.lastBallSeq || 0, ball.seq),
          };
    });
  }, []);
  const updateCommentary = useCallback(({ seq, commentary }) => setBalls(old => old.map(b => b.seq === seq ? { ...b, commentary } : b)), []);
  return { match, setMatch, balls, setBalls, addBall, updateCommentary, loading, error, refresh };
}
