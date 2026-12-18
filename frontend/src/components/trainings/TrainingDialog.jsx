import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function TrainingDialog({ title, busy, onClose, t, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="training-dialog"
      aria-labelledby="training-dialog-title"
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header>
        <h2 id="training-dialog-title">{title}</h2>
        <button
          type="button"
          className="training-icon"
          disabled={busy}
          onClick={onClose}
          aria-label={t("Tutup")}
        >
          <X size={20} />
        </button>
      </header>
      <div className="training-dialog-body">{children}</div>
    </dialog>
  );
}
