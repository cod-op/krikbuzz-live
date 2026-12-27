
export default function Loading({
  label = "Loading match centre…",
}) {
  return (
    <div
      className="state-card"
      role="status"
    >
      {/* Loading Spinner */}
      <span className="spinner" />

      {/* Loading Message */}
      <p>{label}</p>
    </div>
  );
}
