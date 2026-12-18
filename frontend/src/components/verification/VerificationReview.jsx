import { useEffect, useRef, useState } from "react";
import { Check, RotateCcw, ShieldCheck, UserRound, X } from "lucide-react";
import {
  achievementDate,
  achievementLabel,
} from "../../utils/adminAchievements.js";
import {
  submissionDate,
  validRejectionReason,
  verificationCopy,
} from "../../utils/verificationLanguage.js";
import { verificationService } from "../../services/verificationService.js";
import VerificationDocument from "./VerificationDocument.jsx";

export default function VerificationReview({
  achievement,
  language,
  onClose,
  onDecided,
  onReload,
}) {
  const text = verificationCopy(language);
  const dialogRef = useRef(null);
  const reasonRef = useRef(null);
  const inFlight = useRef(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(achievement.status !== "Pending");

  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  function prepare(status) {
    if (status === "Rejected" && !validRejectionReason(reason)) {
      setReasonError(true);
      reasonRef.current?.focus();
      return;
    }
    setReasonError(false);
    setConfirmation(status);
  }

  async function save() {
    if (inFlight.current || locked || !confirmation) return;
    inFlight.current = true;
    setBusy(true);
    try {
      await verificationService.decide(achievement.id, {
        status: confirmation,
        rejectionReason: confirmation === "Rejected" ? reason.trim() : "",
        version: achievement.version,
      });
      onDecided(confirmation);
    } catch {
      setFailed(true);
      // Require a fresh detail fetch after any ambiguous network or concurrency failure.
      setLocked(true);
      setConfirmation(null);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const fields = [
    [text.category, achievementLabel(achievement.category, language)],
    [text.level, achievementLabel(achievement.level, language)],
    [text.organizer, achievement.organizer],
    [text.activityDate, achievementDate(achievement.activityDate, language)],
    [text.submitted, submissionDate(achievement.submittedAt, language)],
    [text.award, achievement.award],
  ];

  return (
    <dialog
      ref={dialogRef}
      className="verification-dialog"
      aria-labelledby="verification-review-title"
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!inFlight.current) onClose();
      }}
    >
      <header className="verification-review-header">
        <div>
          <p>{text.examination}</p>
          <h2 id="verification-review-title">{achievement.name}</h2>
        </div>
        <button
          type="button"
          className="verification-icon-button"
          disabled={busy}
          onClick={onClose}
          aria-label={text.close}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="verification-dialog-content">
        <p className="verification-alert" role="status">
          {failed ? text.saveError : locked ? text.stale : text.opened}
        </p>
        {(failed || locked) && onReload && (
          <div className="verification-button-row">
            <button type="button" className="verification-secondary" onClick={onReload}>
              <RotateCcw size={16} aria-hidden="true" />{text.reloadDetail}
            </button>
          </div>
        )}
        <div className="verification-review-grid">
        <section className="verification-card verification-student">
          <h3>
            <UserRound size={20} aria-hidden="true" />
            {text.student}
          </h3>
          <strong>{achievement.studentName}</strong>
          <p>
            {text.nim}: {achievement.nim}
          </p>
          <span className="verification-status">{achievement.status}</span>
        </section>
        <section className="verification-card verification-information">
          <h3>{text.information}</h3>
          <dl>
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="verification-card verification-description">
          <h3>{text.description}</h3>
          <p>{achievement.description || text.unavailable}</p>
        </section>
        <section className="verification-card verification-certificate">
          <h3>{text.certificate}</h3>
          <VerificationDocument
            file={achievement.certificate}
            label={text.certificate}
            text={text}
          />
        </section>
        <section className="verification-card verification-photos">
          <h3>{text.photos}</h3>
          {achievement.photos?.length ? (
            achievement.photos.map((photo, index) => (
              <VerificationDocument
                key={`${photo.name}-${index}`}
                file={photo}
                label={`${text.photos} ${index + 1}`}
                text={text}
              />
            ))
          ) : (
            <p className="verification-muted">{text.unavailable}</p>
          )}
        </section>
        <section className="verification-card verification-decision">
          <h3>
            <ShieldCheck size={20} aria-hidden="true" />
            {text.decision}
          </h3>
          <p>{text.decisionHint}</p>
          <label htmlFor="verification-reason">{text.reason}</label>
          <textarea
            id="verification-reason"
            ref={reasonRef}
            value={reason}
            maxLength={3000}
            rows={4}
            disabled={busy || locked || Boolean(confirmation)}
            onChange={(event) => setReason(event.target.value)}
            aria-invalid={reasonError}
            aria-describedby={`verification-reason-hint${reasonError ? " verification-reason-error" : ""}`}
          />
          <p id="verification-reason-hint" className="verification-muted">
            {text.reasonHint}
          </p>
          {reasonError && (
            <p
              id="verification-reason-error"
              className="verification-alert"
              role="alert"
            >
              {text.reasonError}
            </p>
          )}
          {confirmation ? (
            <div
              className="verification-confirmation"
              role="group"
              aria-label={text.decision}
            >
              <h4>
                {confirmation === "Verified"
                  ? text.confirmApprove
                  : text.confirmReject}
              </h4>
              <p>
                {achievement.name} · {achievement.studentName} ·{" "}
                {achievement.nim}
              </p>
              {confirmation === "Rejected" && (
                <p className="verification-reason-preview">{reason.trim()}</p>
              )}
              <div className="verification-button-row">
                <button
                  type="button"
                  className="verification-primary"
                  disabled={busy}
                  onClick={save}
                >
                  {busy ? text.saving : text.confirm}
                </button>
                <button
                  type="button"
                  className="verification-secondary"
                  disabled={busy}
                  onClick={() => setConfirmation(null)}
                >
                  {text.cancel}
                </button>
              </div>
            </div>
          ) : (
            <div className="verification-button-row">
              <button
                type="button"
                className="verification-primary"
                disabled={locked || busy}
                onClick={() => prepare("Verified")}
              >
                <Check size={18} aria-hidden="true" />
                {text.approve}
              </button>
              <button
                type="button"
                className="verification-secondary"
                disabled={locked || busy}
                onClick={() => prepare("Rejected")}
              >
                <X size={18} aria-hidden="true" />
                {text.reject}
              </button>
            </div>
          )}
        </section>
        </div>
      </div>
    </dialog>
  );
}
