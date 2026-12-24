import { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import { matchService } from "../services/matchService";
import { getErrorMessage } from "../services/api";
export default function AskMatch({ matchId }) {
  const [question, setQuestion] = useState(""); const [answer, setAnswer] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function ask(e) { e.preventDefault(); if (!question.trim()) return; setBusy(true); setError(""); setAnswer(""); try { setAnswer(await matchService.ask(matchId, question.trim())); } catch(e) { setError(getErrorMessage(e)); } finally { setBusy(false); } }
  return <section className="panel ask-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR MATCH COMPANION</span><h2><Bot size={19}/> Ask the match</h2></div><Sparkles size={18} className="muted-icon"/></div><p className="panel-description">Ask about the match. Answers are based on available match data.</p><form className="ask-form" onSubmit={ask}><label className="sr-only" htmlFor="match-question">Ask a match question</label><input id="match-question" value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Who is the top scorer?" maxLength={240}/><button className="send-btn" disabled={busy || !question.trim()} aria-label="Ask question"><Send size={17}/></button></form>{busy && <p className="form-note">Checking match data…</p>}{error && <p className="form-note" role="alert">{error}</p>}{answer && <div className="answer-box"><strong><Sparkles size={14}/> Match answer</strong><p>{answer}</p></div>}</section>;
}
