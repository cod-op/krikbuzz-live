
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function ErrorMessage({ message, onRetry }) {
  return (
    <div
      className="state-card error-state"
      role="alert"
    >
      {/* Error Icon */}
      <AlertTriangle size={22} />

      {/* Error Heading */}
      <strong>We hit a snag</strong>

      {/* Error Description */}
      <p>
        {message || "Something went wrong."}
      </p>

      {/* Retry Button */}
      {onRetry && (
        <button
          className="button button-secondary"
          onClick={onRetry}
        >
          <RefreshCw size={15} />
          Try again
        </button>
      )}
    </div>
  );
}
