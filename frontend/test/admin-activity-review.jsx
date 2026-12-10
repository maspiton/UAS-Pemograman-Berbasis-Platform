import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '../src/index.css';
import { LanguageProvider } from '../src/contexts/LanguageContext.jsx';
import AdminActivity from '../src/pages/admin/AdminActivity.jsx';

// Synthetic local review only; no database, credentials or environment files.
const actions = ['login', 'create', 'update', 'delete', 'verify', 'reject'];
const items = Array.from({ length: 24 }, (_, index) => ({ id: String(index + 1), userId: String(index % 3 + 1), userName: `Pengguna Uji ${index % 3 + 1}`, userRole: index % 3 ? 'mahasiswa' : 'admin', userIdentifier: 'Uji lokal', action: actions[index % 6], entityName: index % 6 ? `Prestasi pengujian ${index + 1}` : '', entityId: String(index + 1), occurredAt: `2026-12-03T${String(23 - index).padStart(2, '0')}:20:30.123Z`, beforeData: index % 6 > 1 ? { name: 'Prestasi pengujian', status: 'Pending' } : null, afterData: index % 6 ? { name: 'Prestasi pengujian', status: 'Verified' } : null }));
window.fetch = async path => {
  const url = new URL(path, location.origin);
  const q = url.searchParams;
  const id = url.pathname.split('/').at(-1);
  if (id !== 'activity') return { ok: true, json: async () => ({ activity: items.find(item => item.id === id) }) };
  const filtered = items.filter(item => (!q.get('action') || item.action === q.get('action')) && (!q.get('userId') || item.userId === q.get('userId')) && (!q.get('search') || `${item.userName} ${item.entityName}`.toLowerCase().includes(q.get('search').toLowerCase())));
  const page = Math.min(Number(q.get('page') || 1), Math.max(1, Math.ceil(filtered.length / 10)));
  const count = keys => filtered.filter(item => keys.includes(item.action)).length;
  return { ok: true, json: async () => ({ items: filtered.slice((page - 1) * 10, page * 10), total: filtered.length, page, pages: Math.max(1, Math.ceil(filtered.length / 10)), summary: { total: filtered.length, login: count(['login']), create: count(['create']), changes: count(['update', 'delete']), decisions: count(['verify', 'reject']) }, users: [1, 2, 3].map(value => ({ id: String(value), name: `Pengguna Uji ${value}` })) }) };
};
createRoot(document.getElementById('root')).render(<LanguageProvider><main><AdminActivity /></main></LanguageProvider>);
