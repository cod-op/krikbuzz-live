
import { Helmet } from "react-helmet-async";

export default function Seo({ title, description, path = "/" }) {
  // Get website URL from environment variables
  const site =
    import.meta.env.VITE_SITE_URL || "http://localhost:5173";

  // Generate page title
  const fullTitle = title
    ? `${title} | Krikbuzz Live`
    : "Krikbuzz Live | Cricket, in real time";

  // Generate page description
  const desc =
    description ||
    "Live cricket scores, ball-by-ball updates, fan predictions, leaderboard and match chat.";

  return (
    <Helmet>
      {/* Page Title */}
      <title>{fullTitle}</title>

      {/* SEO Description */}
      <meta
        name="description"
        content={desc}
      />

      {/* Canonical URL */}
      <link
        rel="canonical"
        href={`${site}${path}`}
      />

      {/* Open Graph Metadata */}
      <meta
        property="og:title"
        content={fullTitle}
      />

      <meta
        property="og:description"
        content={desc}
      />

      <meta
        property="og:url"
        content={`${site}${path}`}
      />

      {/* Twitter Card Metadata */}
      <meta
        name="twitter:card"
        content="summary"
      />
    </Helmet>
  );
}
