import React from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider } from '../src/contexts/LanguageContext.jsx';
import AdminSettings from '../src/pages/admin/AdminSettings.jsx';
import { adminSettingsService } from '../src/services/adminSettingsService.js';
import '../src/index.css';

// Isolated visual fixture. These identities are test data, never production fallbacks.
let preferences = { language: 'id', notifications: true, compactDisplay: false };
adminSettingsService.get = async () => ({ account: { name: 'Admin Pengujian', email: 'admin@example.test', role: 'admin', username: null, photo: null }, preferences: { ...preferences } });
adminSettingsService.savePreferences = async values => { preferences = { ...values }; return { preferences }; };
adminSettingsService.changePassword = async () => {};

createRoot(document.getElementById('root')).render(<LanguageProvider><div style={{ maxWidth: 1440, margin: 'auto' }}><AdminSettings /></div></LanguageProvider>);
