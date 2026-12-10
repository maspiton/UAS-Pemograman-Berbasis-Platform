import { useEffect, useRef } from 'react';

export default function ActivityDeleteDialog({ item, copy, busy, error, onClose, onConfirm }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return <dialog ref={ref} className="activity-dialog activity-delete-dialog" aria-labelledby="activity-delete-title" aria-describedby="activity-delete-note" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <h2 id="activity-delete-title">{copy.removeTitle}</h2>
    <p id="activity-delete-note">{copy.removeNote}</p>
    <p><strong>{item.userName || '—'}</strong> · {copy.actions[item.action]}{item.entityName ? `: ${item.entityName}` : ''}</p>
    {error && <p role="alert">{copy.removeError}</p>}
    <div className="activity-row-actions"><button type="button" className="activity-button" disabled={busy} autoFocus onClick={onClose}>{copy.cancel}</button><button type="button" className="activity-button activity-delete-button" disabled={busy} onClick={onConfirm}>{busy ? copy.removing : copy.remove}</button></div>
  </dialog>;
}
