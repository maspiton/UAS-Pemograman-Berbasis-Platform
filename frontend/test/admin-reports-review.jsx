import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '../src/index.css';
import { LanguageProvider } from '../src/contexts/LanguageContext.jsx';
import AdminReports from '../src/pages/admin/AdminReports.jsx';

// Synthetic local-only fixtures. No authentication, database or environment files.
const items = Array.from({ length: 14 }, (_, index) => ({ id: String(index + 1), studentName: `Mahasiswa Uji ${index + 1}`, nim: `001234567890${index}`, program: index % 2 ? 'Sistem Informasi' : 'Teknik Informatika', category: index % 2 ? 'Seni' : 'Akademik', name: `Prestasi pengujian ${index + 1}`, year: 2024 + index % 3, status: index % 3 ? 'Verified' : 'Pending' }));
window.fetch = async path => {
  const url = new URL(path, location.origin);
  const q = url.searchParams;
  const filtered = items.filter(item => (!q.get('program') || item.program === q.get('program')) && (!q.get('category') || item.category === q.get('category')) && (!q.get('year') || String(item.year) === q.get('year')));
  const aggregate = key => [...new Set(filtered.map(item => item[key]))].map(label => ({ label, value: filtered.filter(item => item[key] === label).length }));
  const page = Math.min(Number(q.get('page') || 1), Math.max(1, Math.ceil(filtered.length / 10)));
  return { ok: true, json: async () => ({ items: url.pathname.endsWith('/all') ? filtered : filtered.slice((page - 1) * 10, page * 10), total: filtered.length, page, pages: Math.max(1, Math.ceil(filtered.length / 10)), students: 20, programCount: 2,
    summary: { achievements: filtered.length, verified: filtered.filter(item => item.status === 'Verified').length, categories: aggregate('category').length },
    categories: aggregate('category'), years: aggregate('year'), programs: aggregate('program'), ranking: filtered.filter(item => item.status === 'Verified').slice(0, 10).map(item => ({ ...item, studentId: item.id, verified: 1 })), options: { programs: ['Sistem Informasi', 'Teknik Informatika'], categories: ['Akademik', 'Seni'], years: [2026, 2025, 2024] },
  }) };
};
createRoot(document.getElementById('root')).render(<LanguageProvider><main><AdminReports /></main></LanguageProvider>);
