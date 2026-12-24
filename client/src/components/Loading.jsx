export default function Loading({ label = "Loading match centre…" }) { return <div className="state-card" role="status"><span className="spinner"/><p>{label}</p></div>; }
