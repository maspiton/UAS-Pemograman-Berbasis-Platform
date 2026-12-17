const englishLabels = {
  Akademik: "Academic",
  "Non-akademik": "Non-academic",
  Penelitian: "Research",
  Kompetisi: "Competition",
  Organisasi: "Organization",
  Pelatihan: "Training",
  "Pengabdian masyarakat": "Community service",
  Seni: "Arts",
  Olahraga: "Sports",
  Universitas: "University",
  Regional: "Regional",
  Nasional: "National",
  Internasional: "International",
};

export const achievementLabel = (value, language) =>
  (language === "en" ? englishLabels[value] : value) || value || "—";

export function decadeYears(year, currentYear = new Date().getFullYear()) {
  const numericYear = Number(year) || currentYear;
  const start = Math.max(1900, Math.floor(numericYear / 10) * 10);
  return Array.from({ length: 10 }, (_, index) => String(start + index));
}

export function achievementRange(page, pageSize, total) {
  if (!total) return { start: 0, end: 0 };
  return {
    start: (page - 1) * pageSize + 1,
    end: Math.min(page * pageSize, total),
  };
}

export function achievementDate(value, language) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function attachmentBlob(file) {
  if (
    !file ||
    !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
      file.type,
    )
  ) {
    throw new Error("Unsupported attachment");
  }
  const bytes = Uint8Array.from(atob(file.data), (character) =>
    character.charCodeAt(0),
  );
  if (!bytes.length) throw new Error("Empty attachment");
  return new Blob([bytes], { type: file.type });
}
