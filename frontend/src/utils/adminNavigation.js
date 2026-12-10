export const adminMenuGroups = [
  { id: 'utama', label: 'Utama', en: 'Overview', items: [
    { id: 'dashboard', label: 'Dashboard', en: 'Dashboard', icon: 'LayoutDashboard' },
  ] },
  { id: 'data', label: 'Manajemen Data', en: 'Data Management', items: [
    { id: 'students', label: 'Data Mahasiswa', en: 'Student Data', icon: 'UsersRound' },
    { id: 'achievements', label: 'Data Prestasi', en: 'Achievement Data', icon: 'Trophy' },
    { id: 'verification', label: 'Verifikasi Prestasi', en: 'Achievement Verification', icon: 'BadgeCheck' },
    { id: 'organizations', label: 'Data Organisasi', en: 'Organization Data', icon: 'Network' },
    { id: 'trainings', label: 'Data Pelatihan & Seminar', en: 'Training & Seminar Data', icon: 'Presentation' },
  ] },
  { id: 'laporan', label: 'Laporan & Portofolio', en: 'Reports & Portfolios', items: [
    { id: 'reports', label: 'Statistik & Laporan', en: 'Statistics & Reports', icon: 'ChartNoAxesCombined' },
    { id: 'favorites', label: 'Portofolio Favorit', en: 'Favorite Portfolios', icon: 'Bookmark' },
  ] },
  { id: 'akun', label: 'Aktivitas & Akun', en: 'Activity & Account', items: [
    { id: 'activity', label: 'Riwayat Aktivitas', en: 'Activity History', icon: 'History' },
    { id: 'settings', label: 'Pengaturan', en: 'Settings', icon: 'Settings' },
  ] },
];

export const adminText = (language, id, en) => language === 'en' ? en : id;
