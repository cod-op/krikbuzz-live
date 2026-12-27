
import { Clock3 } from "lucide-react";

// Format ball outcome label
function ballLabel(ball) {
  if (ball.isWicket) return "W";

  if (ball.extraType === "wide") {
    return `${ball.runs}wd`;
  }

  if (ball.extraType === "no-ball") {
    return `${ball.batsmanRuns}nb`;
  }

  if (ball.extraType === "bye") {
    return `${ball.extras}b`;
  }

  if (ball.extraType === "leg-bye") {
    return `${ball.extras}lb`;
  }

  return String(ball.runs ?? 0);
}

export default function BallFeed({ balls = [] }) {
  // Get the latest 18 deliveries
  const recent = [...balls].slice(-18).reverse();

  return (
    <section className="panel">
      {/* Panel Header */}
      <div className="panel-heading">
        <div>
          <span className="eyebrow">THE ACTION</span>
          <h2>Ball-by-ball</h2>
        </div>

        <span className="subtle">
          <Clock3 size={14} />
          Latest first
        </span>
      </div>

      {/* Ball-by-ball feed */}
      {recent.length ? (
        <div className="ball-list">
          {recent.map((ball) => (
            <article className="ball-row" key={ball.seq}>
              {/* Ball Result */}
              <div
                className={`ball-chip ${
                  ball.isWicket
                    ? "wicket"
                    : ball.runs === 4 || ball.runs === 6
                    ? "boundary"
                    : ""
                }`}
              >
                {ballLabel(ball)}
              </div>

              {/* Ball Details */}
              <div className="ball-copy">
                <strong>
                  {ball.over}.{ball.ballInOver}
                  <span> · </span>
                  {ball.bowler || "Bowler"} to{" "}
                  {ball.batsman || "Batter"}
                </strong>

                <p>
                  {ball.commentary ||
                    (ball.isWicket
                      ? "Wicket!"
                      : `${ball.runs} run${
                          ball.runs === 1 ? "" : "s"
                        } from the delivery.`)}
                </p>
              </div>

              {/* Delivery Sequence */}
              <small>#{ball.seq}</small>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-inline">
          Waiting for the first delivery. The live feed will appear here.
        </div>
      )}
    </section>
  );
}
