import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import { LanguageProvider } from '../src/contexts/LanguageContext.jsx';
import Settings from '../src/pages/student/Settings.jsx';

// Isolated visual fixture: synthetic data, no real API or database connection.
window.fetch = async () => ({ ok: true, json: async () => ({
  account: { name: 'Mahasiswa Pengujian', nim: '123456789012', studyProgram: 'Sistem Informasi', email: 'mahasiswa@example.test', createdAt: '2026-01-10T00:00:00Z' },
  preferences: { language: 'id', visibility: 'private' },
}) });
createRoot(document.getElementById('root')).render(<LanguageProvider><Settings /></LanguageProvider>);
