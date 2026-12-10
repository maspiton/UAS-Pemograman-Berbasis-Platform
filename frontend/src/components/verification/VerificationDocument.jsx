import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText } from "lucide-react";
import { attachmentBlob } from "../../utils/adminAchievements.js";

export default function VerificationDocument({ file, label, text }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    setUrl("");
    if (!file) return;
    try {
      const next = URL.createObjectURL(attachmentBlob(file));
      setUrl(next);
      return () => URL.revokeObjectURL(next);
    } catch {
      setFailed(true);
    }
  }, [file]);
  if (!file) return <p className="verification-muted">{text.unavailable}</p>;
  return (
    <div className="verification-document">
      <h4 title={file.name}>
        <FileText size={16} aria-hidden="true" />
        {file.name}
      </h4>
      {failed && (
        <p className="verification-alert" role="alert">
          {text.documentError}
        </p>
      )}
      {url && (
        <>
          <div className="verification-preview">
            {file.type === "application/pdf" ? (
              <object data={url} type={file.type} aria-label={label}>
                <p className="verification-alert" role="status">{text.documentError}</p>
              </object>
            ) : (
              !failed && (
                <img src={url} alt={label} onError={() => setFailed(true)} />
              )
            )}
          </div>
          <div className="verification-file-actions">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={16} aria-hidden="true" />
              {text.open}
            </a>
            <a href={url} download={file.name}>
              <Download size={16} aria-hidden="true" />
              {text.download}
            </a>
          </div>
        </>
      )}
    </div>
  );
}
