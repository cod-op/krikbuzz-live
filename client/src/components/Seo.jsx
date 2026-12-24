import { Helmet } from "react-helmet-async";
export default function Seo({ title, description, path = "/" }) {
  const site = import.meta.env.VITE_SITE_URL || "http://localhost:5173";
  const fullTitle = title ? `${title} | Krikbuzz Live` : "Krikbuzz Live | Cricket, in real time";
  const desc = description || "Live cricket scores, ball-by-ball updates, fan predictions, leaderboard and match chat.";
  return <Helmet><title>{fullTitle}</title><meta name="description" content={desc} /><link rel="canonical" href={`${site}${path}`} /><meta property="og:title" content={fullTitle} /><meta property="og:description" content={desc} /><meta property="og:url" content={`${site}${path}`} /><meta name="twitter:card" content="summary" /></Helmet>;
}
