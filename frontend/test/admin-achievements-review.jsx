import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "../src/index.css";
import { LanguageProvider } from "../src/contexts/LanguageContext.jsx";
import AdminAchievements from "../src/pages/admin/AdminAchievements.jsx";

// Synthetic fixtures only. This review never contacts the backend or a database.
const rows = Array.from({ length: 13 }, (_, index) => ({
  id: String(index + 1),
  name: `Prestasi pengujian ${index + 1}`,
  studentName: `Mahasiswa Pengujian ${index + 1}`,
  nim: `1234567890${index + 10}`,
  category: index % 2 ? "Olahraga" : "Akademik",
  level: "Nasional",
  organizer: "Penyelenggara pengujian",
  activityDate: index % 2 ? "2025-04-10" : "2026-03-12",
  award: "Juara 1",
  status: ["Verified", "Pending", "Rejected"][index % 3],
  description: "Deskripsi kegiatan untuk pemeriksaan tampilan detail prestasi.",
  certificate: {
    name: "test-certificate.pdf",
    type: "application/pdf",
    data: btoa("%PDF-1.4\n%%EOF"),
  },
  photos: [],
}));
window.fetch = async (path) => {
  const url = new URL(path, location.origin);
  if (/\/\d+$/.test(url.pathname))
    return {
      ok: true,
      json: async () => ({
        achievement: rows.find(
          (row) => row.id === url.pathname.split("/").pop(),
        ),
      }),
    };
  const {
    search = "",
    category = "",
    year = "",
    sort = "newest",
    page = "1",
  } = Object.fromEntries(url.searchParams);
  const filtered = rows.filter(
    (row) =>
      `${row.name} ${row.studentName} ${row.nim}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (!category || category === row.category) &&
      (!year || row.activityDate.startsWith(year)),
  );
  filtered.sort((a, b) =>
    sort === "name"
      ? a.name.localeCompare(b.name)
      : sort === "student"
        ? a.studentName.localeCompare(b.studentName)
        : sort === "oldest"
          ? a.activityDate.localeCompare(b.activityDate)
          : b.activityDate.localeCompare(a.activityDate),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const current = Math.min(Number(page), pages);
  return {
    ok: true,
    json: async () => ({
      items: filtered.slice((current - 1) * 8, current * 8),
      total: filtered.length,
      pages,
      page: current,
      pageSize: 8,
      summary: {
        total: 13,
        Verified: 5,
        Pending: 4,
        Rejected: 4,
        categories: 2,
      },
      categories: ["Akademik", "Olahraga"],
      years: [2026, 2025],
    }),
  };
};
createRoot(document.getElementById("root")).render(
  <LanguageProvider>
    <main>
      <AdminAchievements />
    </main>
  </LanguageProvider>,
);
