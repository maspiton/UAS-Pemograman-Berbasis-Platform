import { useState } from 'react';
import {
  BadgeCheck, Bookmark, ChartNoAxesCombined, History, LayoutDashboard,
  LoaderCircle, LogOut, Network, PanelLeftClose, PanelLeftOpen, Presentation, Settings,
  Search, Trophy, UsersRound, X,
} from 'lucide-react';
import FstLogo from '../common/FstLogo.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminMenuGroups, adminText } from '../../utils/adminNavigation.js';
import LogoutConfirmation from './LogoutConfirmation.jsx';

const icons = { BadgeCheck, Bookmark, ChartNoAxesCombined, History, LayoutDashboard, Network, Presentation, Settings, Trophy, UsersRound };

export default function AdminSidebar({ activeMenu, onSelect, onLogout, loading, status, collapsed = false, onToggle, onClose, idPrefix = 'admin' }) {
  const { language } = useLanguage();
  const text = (id, en) => adminText(language, id, en);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [query, setQuery] = useState('');
  const menuGroups = adminMenuGroups.map(group => ({ ...group, items: group.items.filter(item => text(item.label, item.en).toLocaleLowerCase().includes(collapsed ? '' : query.trim().toLocaleLowerCase())) })).filter(group => group.items.length);

  return (
    <div className="flex h-full min-h-0 flex-col bg-primary text-white">
      <div className={`flex min-h-24 shrink-0 items-center gap-3 border-b border-white/10 py-5 ${collapsed ? 'justify-center px-3' : 'px-6'}`}>
        <FstLogo className="size-10" />
        <div className={collapsed ? 'sr-only' : 'min-w-0'}>
          <p className="text-[16px] leading-6 font-bold tracking-[-0.02em]">Student Portfolio</p>
          <p className="text-[12px] leading-5 text-on-primary-muted">{text('Portal admin', 'Admin portal')}</p>
        </div>
        {onClose && <button type="button" onClick={onClose} aria-label={text('Tutup menu admin', 'Close admin menu')} className="ml-auto grid size-11 shrink-0 place-items-center rounded-lg text-on-primary hover:bg-accent hover:text-primary focus-visible:outline-accent"><X size={20} aria-hidden="true" /></button>}
      </div>
      <div className={`flex shrink-0 gap-1 px-4 pt-3 ${collapsed ? 'flex-col items-center' : 'items-center'}`}>
        {!collapsed && <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/30 px-3 text-on-primary focus-within:border-accent">
          <Search size={18} className="shrink-0" aria-hidden="true" />
          <span className="sr-only">{text('Cari menu', 'Search menu')}</span>
          <input id={`${idPrefix}-menu-search`} type="search" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setQuery(''); }} placeholder={text('Cari menu...', 'Search menu...')} className="min-h-11 w-full min-w-0 border-0 bg-transparent text-[14px] text-on-primary outline-none placeholder:text-on-primary-muted" />
        </label>}
        {onToggle && <button type="button" onClick={onToggle} aria-label={collapsed ? text('Perluas sidebar', 'Expand sidebar') : text('Perkecil sidebar', 'Collapse sidebar')} title={collapsed ? text('Perluas sidebar', 'Expand sidebar') : text('Perkecil sidebar', 'Collapse sidebar')} aria-expanded={!collapsed} aria-controls={`${idPrefix}-navigation`} className="grid size-11 shrink-0 place-items-center rounded-lg text-on-primary transition-colors hover:bg-accent hover:text-primary focus-visible:outline-accent">
          {collapsed ? <PanelLeftOpen size={20} aria-hidden="true" /> : <PanelLeftClose size={20} aria-hidden="true" />}
        </button>}
      </div>
      <nav id={`${idPrefix}-navigation`} aria-label={text('Menu admin', 'Admin menu')} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 [scrollbar-color:var(--color-ink-subtle)_var(--color-primary)]">
        <div className="space-y-6">
          {!menuGroups.length && <p role="status" className="px-3 text-[13px] text-on-primary-muted">{text('Menu tidak ditemukan', 'No menus found')}</p>}
          {menuGroups.map(group => <section key={group.id} aria-labelledby={`${idPrefix}-${group.id}`}>
            <h2 id={`${idPrefix}-${group.id}`} className={collapsed ? 'sr-only' : 'mb-2 px-3 text-[12px] leading-5 font-medium text-on-primary-muted'}>{text(group.label, group.en)}</h2>
            <ul className="space-y-1">
              {group.items.map(item => {
                const Icon = icons[item.icon];
                const active = activeMenu === item.id;
                const label = text(item.label, item.en);
                return <li key={item.id}><button type="button" title={collapsed ? label : undefined} aria-current={active ? 'page' : undefined} onClick={() => onSelect(item.id)} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[14px] leading-5 font-medium transition-colors duration-150 focus-visible:outline-accent ${collapsed ? 'justify-center' : ''} ${active ? 'bg-accent text-primary' : 'text-on-primary-muted hover:bg-white/10 hover:text-on-primary'}`}>
                  <Icon size={19} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                  <span className={collapsed ? 'sr-only' : ''}>{label}</span>
                </button></li>;
              })}
            </ul>
          </section>)}
        </div>
      </nav>
      <div className="shrink-0 border-t border-white/10 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {status && !status.success && <p role="alert" className="break-words px-1 py-2 text-[13px] leading-5 text-on-primary-muted">{status.message}</p>}
        <button type="button" disabled={loading} onClick={() => setLogoutOpen(true)} aria-haspopup="dialog" title={collapsed ? text('Keluar', 'Log out') : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[14px] font-medium text-on-primary-muted transition-colors hover:bg-white/10 hover:text-on-primary focus-visible:outline-accent ${collapsed ? 'justify-center' : ''}`}>
          {loading ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : <LogOut size={19} aria-hidden="true" />}
          <span className={collapsed ? 'sr-only' : ''}>{loading ? text('Memproses...', 'Processing...') : text('Keluar', 'Log out')}</span>
        </button>
      </div>
      {logoutOpen && <LogoutConfirmation idPrefix={idPrefix} language={language} onCancel={() => setLogoutOpen(false)} onConfirm={() => { setLogoutOpen(false); if (!loading) onLogout(); }} />}
    </div>
  );
}
