import { Download } from "lucide-react";
import { downloadAchievementFile } from "../../utils/studentAchievements.js";
import {
  isOrganizationActive,
  organizationPeriod,
} from "../../utils/studentOrganizations.js";

export default function OrganizationDetail({
  item,
  t,
  language,
  onEdit,
  onClose,
}) {
  return (
    <div className="organization-detail">
      <div className="organization-detail-heading">
        <h3>{item.organizationName}</h3>
        <span className="organization-status">
          {t(isOrganizationActive(item) ? "Aktif" : "Selesai")}
        </span>
      </div>
      <dl className="organization-detail-grid">
        {[
          ["Jabatan atau posisi", item.position],
          ["Periode keanggotaan", organizationPeriod(item, language)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h4>{t("Deskripsi kegiatan")}</h4>
      <p className="organization-description">
        {item.description || t("Belum ada deskripsi kegiatan.")}
      </p>
      <h4>{t("Dokumentasi kegiatan (opsional)")}</h4>
      {item.documentation ? (
        <div className="organization-documentation">
          {item.documentation.type.startsWith("image/") && (
            <img
              src={`data:${item.documentation.type};base64,${item.documentation.data}`}
              alt={t("Dokumentasi kegiatan (opsional)")}
            />
          )}
          <button
            type="button"
            className="organization-button"
            onClick={() => downloadAchievementFile(item.documentation)}
          >
            <Download size={18} />
            <span>{t("Unduh dokumentasi")}</span>
          </button>
          <p className="organization-muted">{item.documentation.name}</p>
        </div>
      ) : (
        <p className="organization-muted">{t("Belum ada dokumentasi")}</p>
      )}
      <footer className="organization-dialog-actions">
        <button type="button" className="organization-button" onClick={onClose}>
          {t("Tutup")}
        </button>
        <button
          type="button"
          className="organization-button organization-primary"
          onClick={onEdit}
        >
          {t("Edit Pengalaman")}
        </button>
      </footer>
    </div>
  );
}
