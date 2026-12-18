import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function OrganizationDialog({
  title,
  onClose,
  busy,
  t,
  children,
}) {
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
      className="organization-dialog"
      aria-labelledby="organization-dialog-title"
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header>
        <h2 id="organization-dialog-title">{title}</h2>
        <button
          type="button"
          className="organization-icon"
          aria-label={t("Tutup")}
          onClick={onClose}
          disabled={busy}
        >
          <X size={20} />
        </button>
      </header>
      <div className="organization-dialog-body">{children}</div>
    </dialog>
  );
}
