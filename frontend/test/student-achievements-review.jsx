import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '../src/index.css';
import { LanguageProvider } from '../src/contexts/LanguageContext.jsx';
import Achievements from '../src/pages/student/Achievements.jsx';
// Match the application's global CSS loading order to catch admin/student collisions.
import '../src/pages/admin/admin-achievements.css';

// Isolated synthetic fixtures. No backend, credentials, or environment files are used.
let rows = Array.from({ length: 19 }, (_, index) => ({
  id: String(index + 1),
  name: `Prestasi pengujian ${index + 1}`,
  category: index % 2 ? 'Teknologi' : 'Akademik',
  level: ['Universitas', 'Regional', 'Nasional', 'Internasional'][index % 4],
  organizer: 'Penyelenggara pengujian',
  activityDate: index % 2 ? '2025-04-10' : '2026-03-12',
  award: 'Juara 1',
  status: ['Verified', 'Pending', 'Rejected'][index % 3],
  rejectionReason: 'Lengkapi sertifikat yang menunjukkan nama peserta dan tanggal kegiatan.',
  description: 'Deskripsi kegiatan untuk pemeriksaan tampilan detail prestasi mahasiswa.',
  certificate: null,
  photos: [],
}));

window.fetch = async (path, options = {}) => {
  const url = new URL(path, location.origin);
  const id = url.pathname.match(/\/(\d+)$/)?.[1];
  const method = options.method || 'GET';
  let result;
  if (method === 'DELETE') {
    rows = rows.filter(row => row.id !== id);
    result = {};
  } else if (['POST', 'PUT'].includes(method)) {
    const achievement = { ...JSON.parse(options.body), id: id || String(Date.now()), status: 'Pending', rejectionReason: '' };
    rows = id ? rows.map(row => row.id === id ? achievement : row) : [achievement, ...rows];
    result = { achievement };
  } else if (id) {
    result = { achievement: rows.find(row => row.id === id) };
  } else {
    const { search = '', category = '', year = '', status = '', page = '1', pageSize = '8' } = Object.fromEntries(url.searchParams);
    const filtered = rows.filter(row => `${row.name} ${row.organizer} ${row.award}`.toLowerCase().includes(search.toLowerCase()) && (!category || category === row.category) && (!year || row.activityDate.startsWith(year)) && (!status || status === row.status));
    const size = Number(pageSize);
    const pages = Math.max(1, Math.ceil(filtered.length / size));
    const current = Math.min(Number(page), pages);
    result = {
      items: filtered.slice((current - 1) * size, current * size),
      total: filtered.length, page: current, pages, pageSize: size,
      summary: Object.fromEntries(['total', 'Verified', 'Pending', 'Rejected'].map(key => [key, key === 'total' ? rows.length : rows.filter(row => row.status === key).length])),
      years: [2026, 2025],
    };
  }
  return { ok: true, json: async () => result };
};

function Review() {
  useEffect(() => {
    const mode = new URLSearchParams(location.search).get('mode');
    if (!['detail', 'form'].includes(mode)) return;
    const timer = window.setTimeout(() => {
      const label = mode === 'detail' ? 'Lihat detail: Prestasi pengujian 3' : 'Edit prestasi: Prestasi pengujian 1';
      document.querySelector(`[aria-label="${label}"]`)?.click();
    }, 100);
    return () => window.clearTimeout(timer);
  }, []);
  return <LanguageProvider><main className="min-h-svh bg-[#f3f4f6]"><Achievements /></main></LanguageProvider>;
}

createRoot(document.getElementById('root')).render(<Review />);
