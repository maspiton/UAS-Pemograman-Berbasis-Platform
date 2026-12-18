import { useRef, useState } from "react";
import { ChevronDown, FileCheck2, Upload, X } from "lucide-react";
import {
  readTrainingCertificate,
  trainingPayload,
  trainingTypes,
  validateTraining,
} from "../../utils/studentTrainings.js";

export default function TrainingForm({
  initial,
  onSave,
  onClose,
  onProcessing,
  busy,
  t,
}) {
  const [draft, setDraft] = useState(() => trainingPayload(initial));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);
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
    setProcessing(true);
    onProcessing(true);
    setMessage("");
    try {
      const certificate = await readTrainingCertificate(file);
      setDraft((current) => ({ ...current, certificate }));
      setErrors((current) => ({ ...current, certificate: undefined }));
    } catch (error) {
      setErrors((current) => ({ ...current, certificate: error.message }));
    } finally {
      setProcessing(false);
      onProcessing(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    const invalid = validateTraining(draft);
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
      id: `training-${name}`,
      name,
      value: draft[name],
      onChange: change,
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? `training-error-${name}` : undefined,
      ...options,
    };
    return (
      <div
        className={`training-field ${name === "description" ? "training-full" : ""}`}
      >
        <label htmlFor={props.id}>
          {t(label)}
          {options.required && " *"}
        </label>
        {name === "type" ? (
          <div className="training-select-control"><select {...props}>
            <option value="">{t("Pilih jenis kegiatan.")}</option>
            {trainingTypes.map((type) => (
              <option key={type} value={type}>
                {t(type)}
              </option>
            ))}
          </select><ChevronDown size={16} aria-hidden="true" /></div>
        ) : name === "description" ? (
          <textarea {...props} rows={5} maxLength={3000} />
        ) : (
          <input {...props} />
        )}
        {errors[name] && (
          <p className="training-alert" id={`training-error-${name}`}>
            {t(errors[name])}
          </p>
        )}
      </div>
    );
  }
  return (
    <form ref={ref} onSubmit={submit} noValidate>
      <p className="training-form-note">{t("Kolom bertanda * wajib diisi.")}</p>
      <fieldset disabled={busy || processing}>
        <div className="training-form-grid">
          {field("name", "Nama pelatihan atau seminar", {
            required: true,
            maxLength: 180,
          })}
          {field("organizer", "Penyelenggara", {
            required: true,
            maxLength: 180,
          })}
          {field("type", "Jenis kegiatan", { required: true })}
          {field("activityDate", "Tanggal pelaksanaan", {
            required: true,
            type: "date",
            min: "1900-01-01",
            max: "9999-12-31",
          })}
          {field("description", "Deskripsi kegiatan")}
          <div className="training-field training-full">
            <label htmlFor="training-certificate">
              {t("Sertifikat keikutsertaan")}
            </label>
            <div className="training-upload">
              <Upload size={24} aria-hidden="true" />
              <input
                id="training-certificate"
                name="certificate"
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={upload}
                aria-invalid={!!errors.certificate}
                aria-describedby="training-upload-help training-error-certificate"
              />
              <p id="training-upload-help">
                {t("PDF, JPG, atau PNG. Maksimal 2 MB.")}{" "}
                {t("Sertifikat dapat ditambahkan setelah kegiatan selesai.")}
              </p>
            </div>
            {draft.certificate && (
              <div className="training-file">
                <FileCheck2 size={20} />
                <span>{draft.certificate.name}</span>
                <button
                  type="button"
                  className="training-icon"
                  aria-label={t("Hapus sertifikat")}
                  onClick={() =>
                    setDraft((current) => ({ ...current, certificate: null }))
                  }
                >
                  <X size={18} />
                </button>
              </div>
            )}
            <p
              id="training-error-certificate"
              className={errors.certificate ? "training-alert" : ""}
            >
              {errors.certificate && t(errors.certificate)}
            </p>
          </div>
        </div>
      </fieldset>
      {message && (
        <p className="training-alert" role="alert">
          {t(message)}
        </p>
      )}
      {processing && <p role="status">{t("Memproses sertifikat...")}</p>}
      <footer className="training-dialog-actions">
        <button
          type="button"
          className="training-button"
          disabled={busy || processing}
          onClick={onClose}
        >
          {t("Batal")}
        </button>
        <button
          type="submit"
          className="training-button training-primary"
          disabled={busy || processing}
        >
          {t(busy ? "Menyimpan..." : "Simpan Kegiatan")}
        </button>
      </footer>
    </form>
  );
}
