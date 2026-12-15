import { useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import FstLogo from '../common/FstLogo.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminMenuGroups, adminText } from '../../utils/adminNavigation.js';
import AdminSidebar from './AdminSidebar.jsx';
import AdminDashboard from '../../pages/admin/AdminDashboard.jsx';
import AdminStudents from '../../pages/admin/AdminStudents.jsx';
import AdminAchievements from '../../pages/admin/AdminAchievements.jsx';
import AdminVerification from '../../pages/admin/AdminVerification.jsx';
import AdminOrganizations from '../../pages/admin/AdminOrganizations.jsx';
import AdminTrainings from '../../pages/admin/AdminTrainings.jsx';
import AdminReports from '../../pages/admin/AdminReports.jsx';
import AdminFavorites from '../../pages/admin/AdminFavorites.jsx';
import AdminActivity from '../../pages/admin/AdminActivity.jsx';
import AdminSettings from '../../pages/admin/AdminSettings.jsx';

export default function AdminLayout({ auth }) {
  const { language } = useLanguage();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const dialogRef = useRef(null);
  const text = (id, en) => adminText(language, id, en);
  const activeItem = adminMenuGroups.flatMap(group => group.items).find(item => item.id === activeMenu);
  const activeLabel = text(activeItem.label, activeItem.en);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = `${activeLabel} | Admin | Student Portfolio`;
  }, [language, activeLabel]);

  useEffect(() => {
    if (!menuOpen) return;
    const dialog = dialogRef.current;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) setMenuOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [menuOpen]);

  const sidebarProps = {
    activeMenu, onSelect: id => { setActiveMenu(id); setMenuOpen(false); },
    onLogout: auth.logout, loading: auth.loading, status: auth.status,
  };

  return (
    <div className="min-h-svh bg-surface-muted">
      <a href="#admin-content" className="fixed -top-24 left-4 z-50 rounded-lg bg-accent px-4 py-3 text-[14px] font-semibold text-primary focus:top-4">{text('Lewati ke konten', 'Skip to content')}</a>
      <aside aria-label={text('Sidebar admin', 'Admin sidebar')} className={`fixed inset-y-0 left-0 hidden transition-[width] duration-200 lg:block ${collapsed ? 'w-20' : 'w-80'}`}>
        <AdminSidebar {...sidebarProps} collapsed={collapsed} onToggle={() => setCollapsed(value => !value)} />
      </aside>
      <header className="flex min-h-18 items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3 text-primary lg:hidden">
        <div className="flex items-center gap-3"><FstLogo className="size-9" /><span className="text-[14px] font-semibold">Student Portfolio</span></div>
        <button type="button" aria-label={text('Buka menu admin', 'Open admin menu')} aria-expanded={menuOpen} aria-controls="admin-mobile-menu" onClick={() => setMenuOpen(true)} className="grid size-11 shrink-0 place-items-center rounded-lg border border-line text-primary transition-colors hover:bg-surface-muted"><Menu size={21} aria-hidden="true" /></button>
      </header>
      <dialog ref={dialogRef} id="admin-mobile-menu" aria-label={text('Navigasi admin', 'Admin navigation')} onClose={() => setMenuOpen(false)} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-primary p-0 text-white backdrop:bg-primary/40 lg:hidden">
        {menuOpen && <AdminSidebar {...sidebarProps} idPrefix="admin-mobile" onClose={() => setMenuOpen(false)} />}
      </dialog>
      <main id="admin-content" tabIndex={-1} aria-label={activeLabel} className={`min-h-[calc(100svh-4.5rem)] outline-none transition-[margin-left] duration-200 lg:min-h-svh ${collapsed ? 'lg:ml-20' : 'lg:ml-80'}`}>
        {activeMenu === 'dashboard' && <AdminDashboard user={auth.user} onOpenVerification={() => setActiveMenu('verification')} />}
        {activeMenu === 'students' && <AdminStudents />}
        {activeMenu === 'achievements' && <AdminAchievements />}
        {activeMenu === 'verification' && <AdminVerification />}
        {activeMenu === 'organizations' && <AdminOrganizations />}
        {activeMenu === 'trainings' && <AdminTrainings />}
        {activeMenu === 'reports' && <AdminReports />}
        {activeMenu === 'favorites' && <AdminFavorites />}
        {activeMenu === 'activity' && <AdminActivity />}
        {activeMenu === 'settings' && <AdminSettings />}
      </main>
    </div>
  );
}
