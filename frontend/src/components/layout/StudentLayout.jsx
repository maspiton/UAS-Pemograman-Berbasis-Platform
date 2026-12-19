import { useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import FstLogo from '../common/FstLogo.jsx';
import StudentSidebar from './StudentSidebar.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { studentMenuGroups } from '../../utils/studentNavigation.js';
import Dashboard from '../../pages/student/Dashboard.jsx';
import Profile from '../../pages/student/Profile.jsx';
import Achievements from '../../pages/student/Achievements.jsx';
import Organizations from '../../pages/student/Organizations.jsx';
import Trainings from '../../pages/student/Trainings.jsx';
import Portfolio from '../../pages/student/Portfolio.jsx';
import Favorites from '../../pages/student/Favorites.jsx';
import Notifications from '../../pages/student/Notifications.jsx';
import Settings from '../../pages/student/Settings.jsx';

export default function StudentLayout({ auth }) {
  const { language, t } = useLanguage();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const dialogRef = useRef(null);
  const activeItem = studentMenuGroups.flatMap(group => group.items).find(item => item.id === activeMenu);
  const activeLabel = activeItem ? (language === 'en' ? activeItem.en : activeItem.label) : 'Dashboard';

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = `${activeLabel} | Student Portfolio`;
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

  function selectMenu(id) {
    setActiveMenu(id);
    setMenuOpen(false);
  }
  const sidebarProps = { activeMenu, onSelect: selectMenu, onLogout: auth.logout, loading: auth.loading, status: auth.status };

  return (
    <div className="min-h-svh bg-surface-muted">
      <a href="#student-content" className="fixed -top-24 left-4 z-50 rounded-lg bg-accent px-4 py-3 text-[14px] font-semibold text-primary focus:top-4">{t('Lewati ke konten')}</a>
      <aside aria-label={t('Sidebar mahasiswa')} className={`fixed inset-y-0 left-0 hidden transition-[width] duration-200 lg:block ${sidebarCollapsed ? 'w-20' : 'w-72'}`}>
        <StudentSidebar {...sidebarProps} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(value => !value)} />
      </aside>
      <header className="flex min-h-18 items-center justify-between gap-4 border-b border-line bg-surface px-5 py-3 text-primary lg:hidden">
        <div className="flex items-center gap-3">
          <FstLogo className="size-9" />
          <span className="text-[14px] font-semibold">Student Portfolio</span>
        </div>
        <button type="button" aria-label={t('Buka menu mahasiswa')} aria-expanded={menuOpen} aria-controls="student-mobile-menu" onClick={() => setMenuOpen(true)} className="grid size-11 shrink-0 place-items-center rounded-lg border border-line text-primary transition-colors hover:bg-surface-muted"><Menu size={21} aria-hidden="true" /></button>
      </header>
      <dialog ref={dialogRef} id="student-mobile-menu" aria-label={t('Navigasi mahasiswa')} onClose={() => setMenuOpen(false)} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-primary p-0 text-white backdrop:bg-primary/40 lg:hidden">
        {menuOpen && <StudentSidebar {...sidebarProps} idPrefix="student-mobile" onClose={() => setMenuOpen(false)} />}
      </dialog>
      <main id="student-content" tabIndex={-1} aria-label={activeLabel} className={`min-h-[calc(100svh-4.5rem)] outline-none transition-[margin-left] duration-200 lg:min-h-svh ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-72'}`}>
        {activeMenu === 'dashboard' && <Dashboard user={auth.user} />}
        {activeMenu === 'profile' && <Profile user={auth.user} />}
      {activeMenu === 'achievements' && <Achievements />}
      {activeMenu === 'organizations' && <Organizations />}
      {activeMenu === 'trainings' && <Trainings />}
      {activeMenu === 'portfolio' && <Portfolio />}
       {activeMenu === 'favorites' && <Favorites />}
       {activeMenu === 'notifications' && <Notifications />}
       {activeMenu === 'settings' && <Settings />}
      </main>
    </div>
  );
}
