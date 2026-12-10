import { BadgeCheck, CheckCheck, Clock3, X } from "lucide-react";
import { verificationSummary } from "../../utils/verificationSummary.js";

const cards = [
  { key: "pending", icon: Clock3, tone: "dark", hint: "pendingHint" },
  { key: "reviewed", icon: CheckCheck, tone: "lime", hint: "reviewedHint" },
  { key: "verified", icon: BadgeCheck, tone: "lime", hint: "verifiedHint" },
  { key: "rejected", icon: X, tone: "white", hint: "rejectedHint" },
];

export default function VerificationSummary({ summary, loading, failed, language, text }) {
  const counts = verificationSummary(summary);
  const format = (value) => value.toLocaleString(language === "en" ? "en-GB" : "id-ID");
  const unavailable = failed || !summary;

  return (
    <section className="verification-summary" aria-label={text.summary} aria-busy={loading}>
      {cards.map(({ key, icon: Icon, tone, hint }) => (
        <article key={key} className={`verification-card verification-summary-card ${tone}`}>
          <div className="verification-summary-top">
            <span className="verification-summary-icon"><Icon size={21} aria-hidden="true" /></span>
            {key === "pending" && <span className="verification-summary-tag">{text.needsReview}</span>}
          </div>
          <div className="verification-summary-value">
            <p>{text[key]}</p>
            <strong>{unavailable ? "—" : format(counts[key])}</strong>
            <span className="verification-summary-hint">{text[hint]}</span>
          </div>
          {key === "reviewed" && !unavailable && (
            <div className="verification-progress">
              <div><span>{text.reviewProgress}</span><strong>{format(counts.progress)}%</strong></div>
              <progress value={counts.reviewed} max={counts.total || 1} aria-label={text.reviewProgress} />
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
