import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '../src/index.css';
import { LanguageProvider } from '../src/contexts/LanguageContext.jsx';
import AdminFavorites from '../src/pages/admin/AdminFavorites.jsx';

// Synthetic, local-only records. Never imported by the production application.
let items = Array.from({ length: 5 }, (_, index) => ({
  id: String(index + 1), name: `Mahasiswa Pengujian ${index + 1}`, nim: `12345678900${index}`,
  studyProgram: index % 2 ? 'Sistem Informasi' : 'Teknik Informatika', photo: '', verifiedAchievements: index + 2,
  highlights: [
    { id: `${index}-a`, name: 'Kompetisi karya ilmiah mahasiswa', award: 'Finalis', year: 2026 },
    { id: `${index}-b`, name: 'Lomba pengembangan aplikasi', award: 'Juara II', year: 2025 },
  ],
}));
window.fetch = async (path, options = {}) => {
  const url = new URL(path, location.origin);
  if (options.method === 'DELETE') { items = items.filter(item => item.id !== url.pathname.split('/').pop()); return { ok: true, json: async () => ({}) }; }
  const search = (url.searchParams.get('search') || '').toLowerCase();
  const program = url.searchParams.get('studyProgram');
  return { ok: true, json: async () => ({ total: items.length, programs: [...new Set(items.map(item => item.studyProgram))], items: items.filter(item => (!program || program === item.studyProgram) && `${item.name} ${item.nim}`.toLowerCase().includes(search)) }) };
};
createRoot(document.getElementById('root')).render(<LanguageProvider><main><AdminFavorites /></main></LanguageProvider>);
