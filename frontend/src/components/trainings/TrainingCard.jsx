import {
  CalendarDays,
  Eye,
  FileCheck2,
  FileClock,
  Pencil,
  Trash2,
} from "lucide-react";
import { trainingDate } from "../../utils/studentTrainings.js";

export default function TrainingCard({
  item,
  index,
  language,
  t,
  opening,
  onOpen,
}) {
  const CertificateIcon = item.hasCertificate ? FileCheck2 : FileClock;
  return (
    <article
      className={`training-card ${index % 3 === 0 ? "training-card-featured" : ""}`}
    >
      <div className="training-card-top">
        <span className="training-type">{t(item.type)}</span>
        <span className="training-state">
          <span className={item.upcoming ? "is-upcoming" : ""} />
          {t(item.upcoming ? "Akan datang" : "Telah diikuti")}
        </span>
      </div>
      <h3>{item.name}</h3>
      <p className="training-organizer">{item.organizer}</p>
      <p className="training-date">
        <CalendarDays size={16} aria-hidden="true" />
        <time dateTime={item.activityDate}>
          {trainingDate(item.activityDate, language)}
        </time>
      </p>
      <p className="training-card-description">
        {item.description || t("Belum ada deskripsi kegiatan.")}
      </p>
      <div className="training-card-footer">
        <span
          className={`training-certificate-state ${item.hasCertificate ? "has-certificate" : ""}`}
        >
          <CertificateIcon size={17} aria-hidden="true" />
          {t(
            item.hasCertificate
              ? "Sertifikat tersedia"
              : "Belum ada sertifikat",
          )}
        </span>
        <div className="training-row-actions">
          {[
            { mode: "detail", label: "Lihat detail", Icon: Eye },
            { mode: "form", label: "Edit kegiatan", Icon: Pencil },
            { mode: "delete", label: "Hapus kegiatan", Icon: Trash2 },
          ].map(({ mode, label, Icon }) => (
            <button
              type="button"
              className="training-icon"
              key={mode}
              disabled={opening}
              title={t(label)}
              aria-label={`${t(label)}: ${item.name}`}
              onClick={() => onOpen(item, mode)}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
