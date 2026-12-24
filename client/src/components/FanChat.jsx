import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { chatService } from "../services/chatService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";

const mergeMessage = (current, message) => {
  if (!message) return current;
  const id = message._id?.toString();
  if (id && current.some((item) => item._id?.toString() === id)) return current;
  return [...current, message].sort(
    (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
  );
};

const senderName = (message) => message.user?.name || message.username || message.userId?.name || "Fan";

export default function FanChat({ matchId, incomingChat, connection }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    chatService.getMessages(matchId)
      .then((rows) => {
        if (active) {
          setMessages((current) => rows.reduce(mergeMessage, current));
        }
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [matchId]);

  useEffect(() => {
    if (incomingChat) {
      setMessages((current) => mergeMessage(current, incomingChat));
    }
  }, [incomingChat]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(event) {
    event.preventDefault();
    if (!user) {
      setError("Log in to join the conversation.");
      return;
    }
    const cleanText = text.trim();
    if (!cleanText || busy) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const message = await chatService.sendMessage(matchId, cleanText);
      setMessages((current) => mergeMessage(current, message));
      setText("");
      setNotice("Message sent.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel chat-panel" aria-busy={loading}>
      <div className="panel-heading">
        <div>
          <span className="eyebrow">THE FAN ZONE</span>
          <h2><MessageCircle size={18} /> Fan chat</h2>
        </div>
        <span className={`subtle chat-connection ${connection === "LIVE" ? "connected" : ""}`}>
          <i aria-hidden="true" /> {connection === "LIVE" ? "LIVE" : connection}
        </span>
      </div>
      <div className="chat-messages" aria-live="polite" aria-relevant="additions text">
        {loading && !messages.length ? (
          <div className="chat-skeleton" role="status" aria-label="Loading match chat">
            <span /><span /><span />
          </div>
        ) : messages.map((message, index) => {
          const createdAt = message.createdAt ? new Date(message.createdAt) : null;
          return (
            <div className="chat-message" key={message._id || `${createdAt?.getTime()}-${index}`}>
              <span className="avatar" aria-hidden="true">{senderName(message).slice(0, 1).toUpperCase()}</span>
              <div>
                <div className="chat-meta">
                  <strong>{senderName(message)}</strong>
                  {createdAt && !Number.isNaN(createdAt.getTime()) && (
                    <time dateTime={createdAt.toISOString()}>
                      {createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </time>
                  )}
                </div>
                <p>{message.text}</p>
              </div>
            </div>
          );
        })}
        {!loading && !messages.length && !error && (
          <div className="empty-inline">No messages yet. Start the match-day conversation.</div>
        )}
        {error && !messages.length && <div className="empty-inline" role="alert">{error}</div>}
        <div ref={endRef} />
      </div>
      <form className="chat-form" onSubmit={send}>
        <label className="sr-only" htmlFor={`fan-message-${matchId}`}>Write a message</label>
        <input
          id={`fan-message-${matchId}`}
          value={text}
          maxLength={500}
          onChange={(event) => setText(event.target.value)}
          placeholder={user ? "Say something about the match…" : "Log in to join the chat"}
          disabled={!user || busy}
          aria-describedby={`fan-chat-status-${matchId}`}
        />
        <button className="send-btn" type="submit" disabled={!user || busy || !text.trim()} aria-label="Send message">
          <Send size={17} />
        </button>
      </form>
      <p className="form-note" id={`fan-chat-status-${matchId}`} role={error ? "alert" : "status"}>
        {error || notice || (busy ? "Sending and moderating your message…" : "")}
      </p>
    </section>
  );
}
