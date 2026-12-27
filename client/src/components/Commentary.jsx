
import { Sparkles } from "lucide-react";

export default function Commentary({ balls = [] }) {
  // Find the latest ball containing commentary
  const latest = [...balls]
    .reverse()
    .find((b) => b.commentary);

  return (
    <section className="panel ai-panel">
      {/* Panel Header */}
      <div className="panel-heading">
        <div>
          <span className="eyebrow">POWERED BY AI</span>

          <h2>
            <Sparkles size={18} />
            Match pulse
          </h2>
        </div>

        <span className="ai-tag">AI INSIGHT</span>
      </div>

      {/* AI Commentary */}
      <p className="ai-quote">
        {latest?.commentary ||
          "The AI commentator is watching every delivery. Insights appear here as the match unfolds."}
      </p>

      <span className="subtle">
        Generated from the latest ball data
      </span>
    </section>
  );
}
