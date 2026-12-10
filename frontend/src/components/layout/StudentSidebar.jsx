import { useState } from 'react';
import LogoutConfirmation from './LogoutConfirmation.jsx';
import {
  Bell, Bookmark, GraduationCap, LayoutDashboard, LoaderCircle, LogOut,
  PanelLeftClose, PanelLeftOpen, PanelsTopLeft, Presentation, Search, Settings, Trophy, UserRound, UsersRound, X,
} from 'lucide-react';
import { studentMenuGroups } from '../../utils/studentNavigation.js';

const icons = { Bell, Bookmark, LayoutDashboard, PanelsTopLeft, Presentation, Settings, Trophy, UserRound, UsersRound };

export default function StudentSidebar({ activeMenu, onSelect, onLogout, loading, status, onClose, collapsed = false, onToggle, idPrefix = 'student' }) {
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [query, setQuery] = useState('');
  const menuGroups = studentMenuGroups.map(group => ({ ...group, items: group.items.filter(item => item.label.toLocaleLowerCase().includes(collapsed ? '' : query.trim().toLocaleLowerCase())) })).filter(group => group.items.length);

  function confirmLogout() {
    setLogoutOpen(false);
    if (!loading) onLogout();
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-brand text-white">
      <div className={`flex min-h-24 shrink-0 items-center gap-3 border-b border-white/10 py-5 ${collapsed ? 'justify-center px-3' : 'px-6'}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime-brand text-slate-brand">
          <GraduationCap size={23} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className={collapsed ? 'sr-only' : 'min-w-0'}>
          <p className="text-[16px] leading-6 font-bold tracking-[-0.02em]">Student Portfolio</p>
          <p className="text-[12px] leading-5 text-gray-300">Portal mahasiswa</p>
        </div>
        {onClose && <button type="button" onClick={onClose} aria-label="Tutup menu mahasiswa" className="ml-auto grid size-11 shrink-0 place-items-center rounded-lg text-gray-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95 focus-visible:outline-lime-brand"><X size={20} aria-hidden="true" /></button>}
      </div>

      <div className={`flex shrink-0 gap-1 px-4 pt-3 ${collapsed ? 'flex-col items-center' : 'items-center'}`}>
        {!collapsed && <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 text-gray-300 focus-within:border-lime-brand focus-within:ring-1 focus-within:ring-lime-brand">
          <Search size={18} className="shrink-0" aria-hidden="true" />
          <span className="sr-only">Cari menu</span>
          <input id={`${idPrefix}-menu-search`} type="search" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') setQuery(''); }} placeholder="Cari menu..." className="min-h-11 w-full min-w-0 border-0 bg-transparent text-[14px] text-white outline-none placeholder:text-gray-400" />
        </label>}
        {onToggle && <button type="button" onClick={onToggle} aria-label={collapsed ? 'Perluas sidebar' : 'Perkecil sidebar'} aria-expanded={!collapsed} aria-controls={`${idPrefix}-navigation`} title={collapsed ? 'Perluas sidebar' : 'Perkecil sidebar'} className="grid size-11 shrink-0 place-items-center rounded-lg text-gray-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95 focus-visible:outline-lime-brand">
          {collapsed ? <PanelLeftOpen size={20} aria-hidden="true" /> : <PanelLeftClose size={20} aria-hidden="true" />}
        </button>}
      </div>

      <nav id={`${idPrefix}-navigation`} aria-label="Menu mahasiswa" className="min-h-0 flex-1 overflow-y-auto px-4 py-6 [scrollbar-color:#6b7280_#1f2937]">
        <div className="space-y-6">
          {!menuGroups.length && <p role="status" className="px-3 text-[13px] text-gray-300">Menu tidak ditemukan</p>}
          {menuGroups.map(group => (
            <section key={group.id} aria-labelledby={`${idPrefix}-${group.id}`}>
              <h2 id={`${idPrefix}-${group.id}`} className={collapsed ? 'sr-only' : 'mb-2 px-3 text-[12px] leading-5 font-medium text-gray-400'}>{group.label}</h2>
              <ul className="space-y-1">
                {group.items.map(item => {
                  const Icon = icons[item.icon];
                  const active = activeMenu === item.id;
                  return <li key={item.id}>
                    <button type="button" title={collapsed ? item.label : undefined} aria-current={active ? 'page' : undefined} onClick={() => onSelect(item.id)} className={`group flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[14px] leading-5 font-medium transition-[background-color,color,transform] duration-150 active:translate-x-0.5 focus-visible:outline-lime-brand ${collapsed ? 'justify-center' : ''} ${active ? 'bg-lime-brand text-slate-brand' : 'text-gray-300 hover:bg-white/[0.07] hover:text-white'}`}>
                      <Icon size={19} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                      <span className={collapsed ? 'sr-only' : ''}>{item.label}</span>
                      {collapsed && <span aria-hidden="true" className="pointer-events-none fixed left-24 z-50 hidden max-w-60 rounded-lg bg-slate-brand px-3 py-2 text-[13px] font-medium text-white shadow-lg group-focus-visible:block">{item.label}</span>}
                      {active && !collapsed && <span aria-hidden="true" className="ml-auto size-1.5 shrink-0 rounded-full bg-slate-brand" />}
                    </button>
                  </li>;
                })}
              </ul>
            </section>
          ))}
        </div>
      </nav>

      <div className="shrink-0 border-t border-white/10 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {status && !status.success && <p role="alert" className={collapsed ? 'fixed bottom-20 left-24 z-50 max-w-64 rounded-lg bg-slate-brand p-3 text-[13px] leading-5 text-gray-200 shadow-lg' : 'mb-3 px-3 text-[13px] leading-5 text-gray-200'}>{status.message}</p>}
        <button type="button" title={collapsed ? 'Keluar' : undefined} disabled={loading} onClick={() => setLogoutOpen(true)} aria-haspopup="dialog" className={`group flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[14px] leading-5 font-medium text-gray-300 transition-[background-color,color,transform] hover:bg-white/[0.07] hover:text-white active:translate-x-0.5 focus-visible:outline-lime-brand ${collapsed ? 'justify-center' : ''}`}>
          {loading ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : <LogOut size={19} strokeWidth={1.8} aria-hidden="true" />}
          <span className={collapsed ? 'sr-only' : ''}>{loading ? 'Memproses...' : 'Keluar'}</span>
          {collapsed && <span aria-hidden="true" className="pointer-events-none fixed left-24 z-50 hidden rounded-lg bg-slate-brand px-3 py-2 text-[13px] text-white shadow-lg group-focus-visible:block">Keluar</span>}
        </button>
      </div>
      {logoutOpen && <LogoutConfirmation idPrefix={idPrefix} onCancel={() => setLogoutOpen(false)} onConfirm={confirmLogout} />}
    </div>
  );
}
