import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '../src/index.css';
import { LanguageProvider } from '../src/contexts/LanguageContext.jsx';
import AdminOrganizations from '../src/pages/admin/AdminOrganizations.jsx';
import AdminOrganizationDetail from '../src/components/admin-organizations/AdminOrganizationDetail.jsx';
import { adminOrganizationCopy } from '../src/utils/adminOrganizationLanguage.js';

// Synthetic, local-only fixtures: no API server, credentials or database connection.
const rows = Array.from({ length: 10 }, (_, index) => ({
  id: String(index + 1), studentName: `Mahasiswa Pengujian ${index + 1}`, nim: `1234567890${index + 10}`,
  organizationName: `Organisasi Pengujian ${index % 3 + 1}`, position: index % 2 ? 'Anggota' : 'Ketua',
  startDate: '2025-01-01', endDate: index % 2 ? '2025-12-31' : null, isActive: index % 2 === 0,
  description: 'Deskripsi kegiatan organisasi untuk pengujian antarmuka terisolasi.',
  descriptionPreview: 'Deskripsi kegiatan organisasi untuk pengujian antarmuka terisolasi.', documentation: null,
}));
window.fetch = async (path) => {
  const url = new URL(path, location.origin);
  const id = url.pathname.match(/\/(\d+)$/)?.[1];
  if (id) return { ok: true, json: async () => ({ organization: rows.find((item) => item.id === id) }) };
  const query = url.searchParams;
  const search = (query.get('search') || '').toLowerCase();
  const filtered = rows.filter((item) => `${item.studentName} ${item.nim} ${item.organizationName}`.toLowerCase().includes(search)
    && (!query.get('position') || query.get('position') === item.position)
    && (!query.get('period') || (query.get('period') === 'active' ? item.isActive : !item.isActive))
    && (!query.get('year') || (item.startDate < `${Number(query.get('year')) + 1}-01-01` && (!item.endDate || item.endDate >= `${query.get('year')}-01-01`))));
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const page = Math.min(Number(query.get('page') || 1), pages);
  return { ok: true, json: async () => ({ items: filtered.slice((page - 1) * 8, page * 8), total: filtered.length,
    page, pages, pageSize: 8, positions: ['Anggota', 'Ketua'], summary: { total: 10, students: 10, organizations: 3, active: 5 } }) };
};
const detail = new URLSearchParams(location.search).has('detail');
createRoot(document.getElementById('root')).render(<LanguageProvider><main>
  {detail ? <AdminOrganizationDetail item={rows[0]} language="id" text={adminOrganizationCopy('id')} onClose={() => { location.search = ''; }} /> : <AdminOrganizations />}
</main></LanguageProvider>);
