import { settingsText } from './settingsLanguage.js';

const copy = {
  id: {
    title: 'Pengaturan', intro: 'Kelola akun admin, keamanan, dan preferensi sistem Anda.',
    account: 'Informasi Akun Admin', accountNote: 'Identitas akun yang sedang Anda gunakan.',
    username: 'Username', role: 'Peran akun', admin: 'Administrator', avatar: 'Foto profil admin',
    identityNote: 'Akun ini menggunakan email untuk masuk. Username dan foto profil belum tersedia.',
    languageNote: 'Pilih bahasa yang paling nyaman untuk Anda.', languageHelp: 'Bahasa dapat dipratinjau sekarang. Simpan untuk menetapkannya sebagai preferensi akun.',
    system: 'Pengaturan Sistem', systemNote: 'Preferensi pribadi untuk ruang kerja admin Anda.',
    notifications: 'Notifikasi sistem', notificationsNote: 'Simpan preferensi penerimaan notifikasi. Pengiriman notifikasi admin belum tersedia.',
    compactDisplay: 'Tampilan ringkas', compactDisplayNote: 'Kurangi jarak antarelemen di halaman Pengaturan.',
    version: 'Versi aplikasi', scope: 'Berlaku untuk akun Anda, bukan pengaturan global aplikasi.',
    save: 'Simpan Perubahan', savePassword: 'Ubah Password', reset: 'Reset Preferensi',
    saveNote: 'Password disimpan terpisah melalui tombol Ubah Password.',
    resetNote: 'Preferensi dikembalikan ke awal. Klik Simpan Perubahan untuk menyimpannya.',
    preferencesSaved: 'Preferensi admin berhasil disimpan.', savedNote: 'Tidak ada perubahan preferensi.',
    required: 'Lengkapi kolom ini.', preview: 'Bahasa antarmuka',
  },
  en: {
    title: 'Settings', intro: 'Manage your admin account, security, and system preferences.',
    account: 'Admin Account Information', accountNote: 'The identity of your current account.',
    username: 'Username', role: 'Account role', admin: 'Administrator', avatar: 'Admin profile photo',
    identityNote: 'This account uses email to sign in. A username and profile photo are not available yet.',
    languageNote: 'Choose the language you prefer to work in.', languageHelp: 'Preview the language now. Save to keep it as your account preference.',
    system: 'System Settings', systemNote: 'Personal preferences for your admin workspace.',
    notifications: 'System notifications', notificationsNote: 'Save your notification preference. Admin notification delivery is not available yet.',
    compactDisplay: 'Compact display', compactDisplayNote: 'Reduce spacing between elements on the Settings page.',
    version: 'Application version', scope: 'Applies to your account, not to global application settings.',
    save: 'Save Changes', savePassword: 'Change Password', reset: 'Reset Preferences',
    saveNote: 'Passwords are saved separately using Change Password.',
    resetNote: 'Default preferences restored. Click Save Changes to save them.',
    preferencesSaved: 'Admin preferences saved.', savedNote: 'No preference changes.',
    required: 'Complete this field.', preview: 'Interface language',
  },
};

export const adminSettingsText = (language, key) => (copy[language] || copy.id)[key] || settingsText(language, key);
