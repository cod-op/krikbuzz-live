import { useCallback, useEffect, useState } from "react";
import { matchService } from "../services/matchService";
import { getErrorMessage } from "../services/api";
export default function useMatch(matchId) {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      setError("");
      const [nextMatch, nextBalls] = await Promise.all([matchService.getMatch(matchId), matchService.getBalls(matchId, 0)]);
      setMatch(nextMatch); setBalls(nextBalls);
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  }, [matchId]);
  useEffect(() => { refresh(); }, [refresh]);
  const addBall = useCallback((event) => {
    const ball = event.ball || event;
    if (!Number.isSafeInteger(ball.seq)) return;
    setBalls((old) => old.some((item) => item.seq === ball.seq)
      ? old
      : [...old, ball].sort((a, b) => a.seq - b.seq));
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
