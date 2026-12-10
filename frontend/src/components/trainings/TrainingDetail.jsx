import { trainingDate } from "../../utils/studentTrainings.js";
import TrainingCertificate from "./TrainingCertificate.jsx";

export default function TrainingDetail({ item, language, t, onClose, onEdit }) {
  return (
    <div className="training-detail">
      <h3>{item.name}</h3>
      <dl className="training-detail-grid">
        {[
          ["Penyelenggara", item.organizer],
          ["Jenis kegiatan", t(item.type)],
          ["Tanggal pelaksanaan", trainingDate(item.activityDate, language)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h4>{t("Deskripsi kegiatan")}</h4>
      <p className="training-description">
        {item.description || t("Belum ada deskripsi kegiatan.")}
      </p>
      <h4>{t("Sertifikat keikutsertaan")}</h4>
      <TrainingCertificate file={item.certificate} t={t} />
      <footer className="training-dialog-actions">
        <button type="button" className="training-button" onClick={onClose}>
          {t("Tutup")}
        </button>
        <button
          type="button"
          className="training-button training-primary"
          onClick={onEdit}
        >
          {t("Edit Kegiatan")}
        </button>
      </footer>
    </div>
  );
}
