import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function AchievementDialog({ title, onClose, busy = false, closeLabel = 'Tutup', children }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return <dialog ref={ref} className="achievement-dialog" aria-labelledby="achievement-dialog-title" aria-busy={busy} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <header><h2 id="achievement-dialog-title">{title}</h2><button type="button" className="achievement-icon" aria-label={closeLabel} onClick={onClose} disabled={busy}><X size={20} /></button></header>
    <div className="achievement-dialog-body">{children}</div>
  </dialog>;
}
