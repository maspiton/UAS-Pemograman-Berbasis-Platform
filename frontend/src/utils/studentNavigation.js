const menuGroups = [
  { id: 'utama', label: 'Utama', en: 'Main', items: [
    { id: 'dashboard', label: 'Dashboard', en: 'Dashboard', icon: 'LayoutDashboard' },
    { id: 'profile', label: 'Profil Saya', en: 'My Profile', icon: 'UserRound' },
  ] },
  { id: 'rekam-jejak', label: 'Rekam Jejak', en: 'Track Record', items: [
    { id: 'achievements', label: 'Prestasi Saya', en: 'My Achievements', icon: 'Trophy' },
    { id: 'organizations', label: 'Pengalaman Organisasi', en: 'Organization Experience', icon: 'UsersRound' },
    { id: 'trainings', label: 'Pelatihan & Seminar', en: 'Training & Seminars', icon: 'Presentation' },
  ] },
  { id: 'portofolio', label: 'Portofolio', en: 'Portfolio', items: [
    { id: 'portfolio', label: 'Portofolio Digital', en: 'Digital Portfolio', icon: 'PanelsTopLeft' },
    { id: 'favorites', label: 'Portofolio Favorit', en: 'Favorite Portfolios', icon: 'Bookmark' },
  ] },
  { id: 'akun', label: 'Akun', en: 'Account', items: [
    { id: 'notifications', label: 'Notifikasi', en: 'Notifications', icon: 'Bell' },
    { id: 'settings', label: 'Pengaturan', en: 'Settings', icon: 'Settings' },
  ] },
];

export const studentMenuGroups = menuGroups;
export const studentText = (language, id, en) => language === 'en' ? en : id;
