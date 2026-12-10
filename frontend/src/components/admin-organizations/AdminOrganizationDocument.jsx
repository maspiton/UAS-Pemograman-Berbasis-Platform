import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText } from 'lucide-react';
import { attachmentBlob } from '../../utils/adminAchievements.js';

export default function AdminOrganizationDocument({ file, text }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setUrl('');
    setFailed(false);
    if (!file) return;
    try {
      const next = URL.createObjectURL(attachmentBlob(file));
      setUrl(next);
      return () => URL.revokeObjectURL(next);
    } catch {
      setFailed(true);
    }
  }, [file]);

  if (!file) return <p className="ao-muted">{text.noDocumentation}</p>;
  return (
    <div className="ao-document">
      <div className="ao-file-name"><FileText size={18} aria-hidden="true" /><strong>{file.name}</strong></div>
      {failed && <p className="ao-alert" role="alert">{text.documentError}</p>}
      {url && <>
        {!failed && <div className="ao-preview">
          {file.type === 'application/pdf' ? (
            <object data={url} type="application/pdf" aria-label={text.documentation}>
              <p className="ao-alert" role="status">{text.documentError}</p>
            </object>
          ) : <img src={url} alt={text.documentation} onError={() => setFailed(true)} />}
        </div>}
        <div className="ao-actions">
          <a className="ao-button" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} aria-hidden="true" />{text.open}</a>
          <a className="ao-button ao-button-primary" href={url} download={file.name}><Download size={17} aria-hidden="true" />{text.download}</a>
        </div>
      </>}
    </div>
  );
}
