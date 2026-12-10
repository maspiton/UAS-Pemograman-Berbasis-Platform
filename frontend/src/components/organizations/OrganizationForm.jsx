import { useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import {
  organizationPayload,
  validateOrganization,
} from "../../utils/studentOrganizations.js";
import { readAchievementFile } from "../../utils/studentAchievements.js";

export default function OrganizationForm({
  initial,
  onSave,
  onCancel,
  onProcessing,
  busy,
  t,
}) {
  const [draft, setDraft] = useState(() => organizationPayload(initial));
  const [ongoing, setOngoing] = useState(!initial.endDate);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [fileBusy, setFileBusy] = useState(false);
  const ref = useRef(null);
  function change(event) {
    setDraft((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }
  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setFileBusy(true);
    onProcessing(true);
    setMessage("");
    try {
      const documentation = await readAchievementFile(file);
      setDraft((current) => ({ ...current, documentation }));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setFileBusy(false);
      onProcessing(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    const invalid = validateOrganization(draft);
    setErrors(invalid);
    setMessage("");
    if (Object.keys(invalid).length) {
      setMessage("Periksa kembali kolom yang ditandai.");
      ref.current.elements[Object.keys(invalid)[0]]?.focus();
      return;
    }
    try {
      await onSave(draft);
    } catch (error) {
      setErrors(error.fields || {});
      setMessage(error.message || "Permintaan gagal. Silakan coba lagi.");
      ref.current.elements[Object.keys(error.fields || {})[0]]?.focus();
    }
  }
  function field(name, label, options = {}) {
    const props = {
      id: `organization-${name}`,
      name,
      value: draft[name],
      onChange: change,
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name]
        ? `organization-error-${name}`
        : undefined,
      ...options,
    };
    return (
      <div
        className={`organization-field ${name === "description" ? "organization-full" : ""}`}
      >
        <label htmlFor={props.id}>
          {t(label)}
          {options.required && " *"}
        </label>
        {name === "description" ? (
          <textarea {...props} rows={5} maxLength={3000} />
        ) : (
          <input {...props} />
        )}
        {errors[name] && (
          <p id={`organization-error-${name}`} className="organization-alert">
            {t(errors[name])}
          </p>
        )}
      </div>
    );
  }
  return (
    <form ref={ref} onSubmit={submit} noValidate>
      <p className="organization-muted">{t("Kolom bertanda * wajib diisi.")}</p>
      <fieldset disabled={busy || fileBusy}>
        <div className="organization-form-grid">
          {field("organizationName", "Nama organisasi", {
            required: true,
            maxLength: 180,
          })}
          {field("position", "Jabatan atau posisi", {
            required: true,
            maxLength: 120,
          })}
          {field("startDate", "Tanggal mulai", {
            required: true,
            type: "date",
            min: "1900-01-01",
            max: new Date().toISOString().slice(0, 10),
          })}
          {field("endDate", "Tanggal selesai", {
            type: "date",
            min: draft.startDate || "1900-01-01",
            disabled: ongoing,
          })}
          <label className="organization-checkbox organization-full">
            <input
              type="checkbox"
              checked={ongoing}
              onChange={(event) => {
                setOngoing(event.target.checked);
                if (event.target.checked)
                  setDraft((current) => ({ ...current, endDate: "" }));
              }}
            />
            {t("Masih menjadi anggota organisasi ini")}
          </label>
          {field("description", "Deskripsi kegiatan")}
          <div className="organization-field organization-full">
            <label htmlFor="organization-documentation">
              {t("Dokumentasi kegiatan (opsional)")}
            </label>
            <div className="organization-upload">
              <Upload size={24} aria-hidden="true" />
              <input
                id="organization-documentation"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={upload}
              />
              <p>{t("PDF, JPG, PNG, atau WebP. Maksimal 2 MB.")}</p>
            </div>
            {draft.documentation && (
              <div className="organization-file">
                <FileText size={20} aria-hidden="true" />
                <span>{draft.documentation.name}</span>
                <button
                  type="button"
                  className="organization-icon"
                  aria-label={t("Hapus berkas")}
                  onClick={() =>
                    setDraft((current) => ({ ...current, documentation: null }))
                  }
                >
                  <X size={18} />
                </button>
              </div>
            )}
            {errors.documentation && (
              <p className="organization-alert">{t(errors.documentation)}</p>
            )}
          </div>
        </div>
      </fieldset>
      {message && (
        <p className="organization-alert" role="alert">
          {t(message)}
        </p>
      )}
      {fileBusy && <p role="status">{t("Memproses berkas...")}</p>}
      <footer className="organization-dialog-actions">
        <button
          type="button"
          className="organization-button"
          disabled={busy || fileBusy}
          onClick={onCancel}
        >
          {t("Batal")}
        </button>
        <button
          type="submit"
          className="organization-button organization-primary"
          disabled={busy || fileBusy}
        >
          {t(busy ? "Menyimpan..." : "Simpan Pengalaman")}
        </button>
      </footer>
    </form>
  );
}
