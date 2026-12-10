import { useEffect, useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { certificateBlob } from "../../utils/studentTrainings.js";

export default function TrainingCertificate({ file, t }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(certificateBlob(file));
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  if (!file)
    return <p className="training-muted">{t("Belum ada sertifikat")}</p>;
  return (
    <div className="training-certificate">
      <div className="training-certificate-preview">
        {url &&
          (file.type === "application/pdf" ? (
            <object data={url} type="application/pdf" aria-label={t("Sertifikat keikutsertaan")}>
              <a href={url} target="_blank" rel="noopener noreferrer">{t("Lihat sertifikat")}</a>
            </object>
          ) : (
            <img src={url} alt={t("Sertifikat keikutsertaan")} />
          ))}
      </div>
      <p className="training-certificate-name" title={file.name}>{file.name}</p>
      <div className="training-certificate-actions">
        <a
          className="training-button"
          href={url || undefined}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={17} />
          {t("Lihat sertifikat")}
        </a>
        <a
          className="training-button"
          href={url || undefined}
          download={file.name}
        >
          <Download size={17} />
          {t("Unduh sertifikat")}
        </a>
      </div>
    </div>
  );
}
