export function verificationSummary(summary = {}) {
  const count = (key) => Math.max(0, Number(summary?.[key]) || 0);
  const pending = count("pending");
  const reviewed = count("reviewed");
  const total = pending + reviewed;

  return {
    pending,
    reviewed,
    verified: count("verified"),
    rejected: count("rejected"),
    total,
    progress: total ? Math.round((reviewed / total) * 100) : 0,
  };
}
