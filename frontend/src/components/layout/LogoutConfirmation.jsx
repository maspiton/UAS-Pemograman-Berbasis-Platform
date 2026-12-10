import { useEffect, useRef } from 'react';
import { LogOut } from 'lucide-react';

export default function LogoutConfirmation({ onCancel, onConfirm, idPrefix, language = 'id' }) {
  const english = language === 'en';
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${idPrefix}-logout-title`}
      aria-describedby={`${idPrefix}-logout-description`}
      onCancel={event => { event.preventDefault(); onCancel(); }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-slate-brand shadow-xl backdrop:bg-slate-950/50"
    >
      <span className="mb-5 grid size-12 place-items-center rounded-xl bg-lime-brand"><LogOut size={24} aria-hidden="true" /></span>
      <h2 id={`${idPrefix}-logout-title`} className="text-[20px] font-semibold tracking-tight">{english ? 'Log out of your account?' : 'Keluar dari akun?'}</h2>
      <p id={`${idPrefix}-logout-description`} className="mt-3 text-[14px] leading-6 text-gray-600">{english ? 'This will end your session. Make sure your changes are saved before logging out.' : 'Anda akan mengakhiri sesi ini. Pastikan perubahan Anda sudah disimpan sebelum keluar.'}</p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
        <button type="button" autoFocus onClick={onCancel} className="min-h-11 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-[14px] font-semibold transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-gray-100 active:translate-y-0">{english ? 'Cancel' : 'Batal'}</button>
        <button type="button" onClick={onConfirm} className="min-h-11 flex-1 rounded-lg border border-lime-brand bg-lime-brand px-4 py-3 text-[14px] font-semibold transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-[#94d62a] active:translate-y-0">{english ? 'Yes, log out' : 'Ya, keluar'}</button>
      </div>
    </dialog>
  );
}
