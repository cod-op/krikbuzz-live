import { useEffect, useRef, useState } from "react";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
const configuredUrl = import.meta.env.VITE_WS_URL || apiUrl.replace(/^http/, "ws");
const WS_BASE = configuredUrl.replace(/\/ws\/?$/, "").replace(/\/$/, "");

export default function useWebSocket(matchId, initialSeq = 0, onEvent) {
  const [status, setStatus] = useState("OFFLINE");
  const [lastSeq, setLastSeq] = useState(initialSeq);
  const socketRef = useRef(null);
  const callbackRef = useRef(onEvent);
  const seqRef = useRef(initialSeq);

  useEffect(() => {
    callbackRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!matchId) {
      setStatus("OFFLINE");
      return undefined;
    }

    let active = true;
    let retryTimer;
    let retry = 0;
    seqRef.current = initialSeq;
    setLastSeq(initialSeq);

    const scheduleReconnect = () => {
      if (!active) return;
      retry += 1;
      setStatus(retry >= 4 ? "OFFLINE" : "RECONNECTING");
      const delay = Math.min(1000 * (2 ** (retry - 1)), 15000);
      retryTimer = setTimeout(connect, delay);
    };

    const connect = () => {
      if (!active) return;
      setStatus(retry >= 4 ? "OFFLINE" : "RECONNECTING");

      let socket;
      try {
        socket = new WebSocket(
          `${WS_BASE}/ws?matchId=${encodeURIComponent(matchId)}&since=${seqRef.current}`
        );
      } catch {
        scheduleReconnect();
        return;
      }

      socketRef.current = socket;
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === "connected") {
            retry = 0;
            setStatus("LIVE");
            callbackRef.current?.(message);
            return;
          }

          if (message.type === "ball") {
            if (
              !Number.isSafeInteger(message.seq) ||
              !message.ball ||
              message.ball.seq !== message.seq ||
              message.seq <= seqRef.current
            ) {
              return;
            }

            // A sequence gap means this connection cannot be trusted; replay
            // from the last event actually applied by the component.
            if (message.seq !== seqRef.current + 1) {
              socket.close();
              return;
            }
          }

          callbackRef.current?.(message);
          if (message.type === "ball") {
            seqRef.current = message.seq;
            setLastSeq(message.seq);
          }
        } catch {
          socket.close();
        }
      };

      socket.onerror = () => socket.close();
      socket.onclose = () => {
        if (socketRef.current === socket) socketRef.current = null;
        scheduleReconnect();
      };
    };

    connect();
    return () => {
      active = false;
      clearTimeout(retryTimer);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [matchId]);

  return { status, lastSeq, socket: socketRef };
}
