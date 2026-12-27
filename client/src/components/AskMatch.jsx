
import { useState } from "react";
import { Bot, Mic, Send, Sparkles } from "lucide-react";

import { matchService } from "../services/matchService";
import { getErrorMessage } from "../services/api";

export default function AskMatch({ matchId }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);

  const Speech =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  // Voice input
  function listen() {
    const rec = new Speech();

    rec.lang = "en-IN";

    rec.onresult = (e) => {
      const said = e.results[0][0].transcript;

      setQuestion(said);
      run(said, true);
    };

    rec.onerror = () => {
      setError(
        "Could not hear you. Allow the microphone or type your question."
      );
    };

    rec.onend = () => {
      setListening(false);
    };

    setListening(true);
    rec.start();
  }

  // Form submission
  function ask(e) {
    e.preventDefault();
    run(question, false);
  }

  // Ask match API
  async function run(q, speak) {
    if (!q.trim()) return;

    setBusy(true);
    setError("");
    setAnswer("");

    try {
      const reply = await matchService.ask(matchId, q.trim());

      setAnswer(reply);

      if (speak) {
        window.speechSynthesis?.speak(
          new SpeechSynthesisUtterance(reply)
        );
      }
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel ask-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">YOUR MATCH COMPANION</span>

          <h2>
            <Bot size={19} />
            Ask the match
          </h2>
        </div>

        <Sparkles size={18} className="muted-icon" />
      </div>

      <p className="panel-description">
        Ask about the match. Answers are based on available match data.
      </p>

      <form className="ask-form" onSubmit={ask}>
        <label className="sr-only" htmlFor="match-question">
          Ask a match question
        </label>

        <input
          id="match-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Who is the top scorer?"
          maxLength={240}
        />

        {Speech && (
          <button
            type="button"
            className="send-btn"
            onClick={listen}
            disabled={busy || listening}
            aria-label={listening ? "Listening" : "Ask by voice"}
          >
            <Mic size={17} />
          </button>
        )}

        <button
          className="send-btn"
          disabled={busy || !question.trim()}
          aria-label="Ask question"
        >
          <Send size={17} />
        </button>
      </form>

      {busy && (
        <p className="form-note">
          Checking match data…
        </p>
      )}

      {error && (
        <p className="form-note" role="alert">
          {error}
        </p>
      )}

      {answer && (
        <div className="answer-box">
          <strong>
            <Sparkles size={14} />
            Match answer
          </strong>

          <p>{answer}</p>
        </div>
      )}
    </section>
  );
}
