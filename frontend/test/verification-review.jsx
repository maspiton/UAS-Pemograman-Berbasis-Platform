import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "../src/index.css";
import { LanguageProvider } from "../src/contexts/LanguageContext.jsx";
import AdminVerification from "../src/pages/admin/AdminVerification.jsx";
import VerificationReview from "../src/components/verification/VerificationReview.jsx";
import "../src/pages/admin/admin-verification.css";

// Isolated synthetic fixtures; never contacts a database or the backend.
const rows = Array.from({ length: 10 }, (_, index) => ({
  id: String(index + 1),
  name: `Pengajuan pengujian ${index + 1}`,
  studentName: `Mahasiswa Pengujian ${index + 1}`,
  nim: `1234567890${index + 10}`,
  category: "Akademik",
  level: "Nasional",
  organizer: "Penyelenggara pengujian",
  submittedAt: "2026-12-03T10:30:00Z",
  activityDate: "2026-11-20",
  status: "Pending",
  award: "Juara 1",
  description:
    "Deskripsi pengujian tampilan pemeriksaan prestasi. Data ini hanya digunakan dalam fixture terisolasi.",
  version: "2026-12-03 10:30:00+00",
  certificate: null,
  photos: [],
}));
window.fetch = async (path, options = {}) => {
  const url = new URL(path, location.origin);
  const id = url.pathname.match(/\/(\d+)$/)?.[1];
  if (options.method === "PATCH") {
    const decision = JSON.parse(options.body);
    const record = rows.find((row) => row.id === id);
    if (record.status !== "Pending")
      return { ok: false, json: async () => ({ message: "Conflict" }) };
    Object.assign(record, {
      status: decision.status,
      rejectionReason: decision.rejectionReason,
    });
    return { ok: true, json: async () => ({ achievement: record }) };
  }
  if (id)
    return {
      ok: true,
      json: async () => ({ achievement: rows.find((row) => row.id === id) }),
    };
  const search = (url.searchParams.get("search") || "").toLowerCase();
  const filtered = rows.filter(
    (row) =>
      row.status === "Pending" &&
      `${row.name} ${row.studentName} ${row.nim}`
        .toLowerCase()
        .includes(search),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const page = Math.min(Number(url.searchParams.get("page") || 1), pages);
  const verified = rows.filter((row) => row.status === "Verified").length;
  const rejected = rows.filter((row) => row.status === "Rejected").length;
  return {
    ok: true,
    json: async () => ({
      items: filtered.slice((page - 1) * 8, page * 8),
      total: filtered.length,
      page,
      pages,
      pageSize: 8,
      categories: ["Akademik"],
      summary: {
        pending: rows.length - verified - rejected,
        reviewed: verified + rejected,
        verified,
        rejected,
      },
    }),
  };
};
const detail = new URLSearchParams(location.search).has("detail");
createRoot(document.getElementById("root")).render(
  <LanguageProvider>
    <main>
      {detail ? (
        <VerificationReview
          achievement={rows[0]}
          language="id"
          onClose={() => {
            location.search = "";
          }}
          onDecided={() => {
            location.search = "";
          }}
        />
      ) : (
        <AdminVerification />
      )}
    </main>
  </LanguageProvider>,
);
