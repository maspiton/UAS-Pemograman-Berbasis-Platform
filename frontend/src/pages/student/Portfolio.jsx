import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Download,
  ExternalLink,
  FileText,
  LoaderCircle,
  Languages,
  Printer,
  QrCode,
  ShieldCheck,
  UserRound,
  UsersRound,
  Award,
  BookOpenCheck,
  Check,
  Copy,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import { api } from "../../services/api.js";
import { certificateBlob, trainingDate } from "../../utils/studentTrainings.js";
import "./portfolio.css";

const empty = {
  profile: {},
  achievements: [],
  organizations: [],
  trainings: [],
};
const formatDate = (value, language) =>
  value ? trainingDate(value, language) : "—";

function Attachment({ file, label }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file?.data) return undefined;
    const next = URL.createObjectURL(certificateBlob(file));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  if (!file || !url) return null;
  return (
    <a className="portfolio-file" href={url} target="_blank" rel="noreferrer">
      <FileText size={15} aria-hidden="true" />
      {label || file.name}
      <ExternalLink size={13} aria-hidden="true" />
    </a>
  );
}

function SectionHeading({ icon: Icon, title, count }) {
  return (
    <div className="portfolio-section-heading">
      <div className="portfolio-section-title">
        <span className="portfolio-icon">
          <Icon size={18} aria-hidden="true" />
        </span>
        <h2>{title}</h2>
      </div>
      {count !== undefined && <span className="portfolio-count">{count}</span>}
    </div>
  );
}

export default function Portfolio({ sharedNim }) {
  const { language, toggleLanguage } = useLanguage();
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [qr, setQr] = useState("");
  const [copyState, setCopyState] = useState("");
  const copyTimer = useRef(null);
  const t = (id, en) => (language === "en" ? en : id);
  useEffect(() => {
    let active = true;
    api(
      sharedNim ? `portfolios/${sharedNim}` : "student/portfolio",
      null,
      "GET",
    )
      .then((result) => {
        if (active) setData({ ...empty, ...result });
      })
      .catch(
        () =>
          active &&
          setNotice(
            t(
              "Portofolio tidak tersedia.",
              "Portfolio unavailable.",
            ),
          ),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [sharedNim]);
  const { profile, achievements, organizations, trainings } = data;
  const portfolioUrl = `${window.location.origin}/portfolio/${profile.nim || "mahasiswa"}`;
  useEffect(() => {
    QRCode.toDataURL(portfolioUrl, {
      width: 160,
      margin: 1,
      color: { dark: "#1e3a8a", light: "#ffffff" },
    })
      .then(setQr)
      .catch(() => {});
  }, [portfolioUrl]);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  async function copyPortfolioLink() {
    if (!portfolioUrl) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(portfolioUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const textarea = document.createElement("textarea");
      textarea.value = portfolioUrl;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
      textarea.remove();
    }
    clearTimeout(copyTimer.current);
    setCopyState(copied ? "copied" : "failed");
    copyTimer.current = setTimeout(() => setCopyState(""), 2000);
  }
  const summary = useMemo(
    () => [
      {
        label: t("Prestasi terverifikasi", "Verified achievements"),
        value: achievements.length,
        tone: "dark",
        Icon: Award,
      },
      {
        label: t("Pengalaman organisasi", "Organization experience"),
        value: organizations.length,
        tone: "lime",
        Icon: UsersRound,
      },
      {
        label: t("Pelatihan & seminar", "Training & seminars"),
        value: trainings.length,
        tone: "dark",
        Icon: BookOpenCheck,
      },
      {
        label: t("Dokumen pendukung", "Supporting documents"),
        value: [...achievements, ...organizations, ...trainings].filter(
          (item) => item.certificate || item.documentation,
        ).length,
        tone: "white",
        Icon: FileText,
      },
    ],
    [achievements, organizations, trainings, language],
  );
  function downloadPdf() {
    const doc = new jsPDF();
    let y = 20;
    const line = (text, size = 11, gap = 7) => {
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(String(text || "—"), 175);
      doc.text(lines, 18, y);
      y += lines.length * 5 + gap;
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
    };
    doc.setFont("helvetica", "bold");
    line(t("PORTOFOLIO DIGITAL", "DIGITAL PORTFOLIO"), 18, 10);
    doc.setFont("helvetica", "normal");
    line(profile.name, 15);
    line(
      `${profile.nim || "—"} • ${profile.studyProgram || "—"} • ${profile.faculty || "—"}`,
      10,
      10,
    );
    if (profile.bio?.trim()) {
      line(t("Tentang Saya", "About Me"), 13, 4);
      line(profile.bio);
    }
    line(t("Prestasi terverifikasi", "Verified achievements"), 13, 4);
    achievements.forEach((item) =>
      line(
        `${item.name} — ${item.award} (${item.organizer}, ${formatDate(item.activityDate, language)})`,
      ),
    );
    line(t("Pengalaman organisasi", "Organization experience"), 13, 4);
    organizations.forEach((item) =>
      line(
        `${item.organizationName} — ${item.position} (${formatDate(item.startDate, language)}–${item.endDate ? formatDate(item.endDate, language) : t("Sekarang", "Present")})`,
      ),
    );
    line(t("Pelatihan & seminar", "Training & seminars"), 13, 4);
    trainings.forEach((item) =>
      line(
        `${item.name} — ${item.organizer} (${formatDate(item.activityDate, language)})`,
      ),
    );
    doc.save(`portofolio-${profile.nim || "mahasiswa"}.pdf`);
    setNotice(t("PDF berhasil diunduh.", "PDF downloaded successfully."));
  }
  function printPortfolio() {
    window.print();
  }
  if (loading)
    return (
      <div className="portfolio-page">
        <div className="portfolio-loading-card" role="status" aria-live="polite">
          <LoaderCircle className="portfolio-spinner" size={30} aria-hidden="true" />
          <span>{t("Memuat portofolio...", "Loading portfolio...")}</span>
        </div>
      </div>
    );
  return (
    <div className="portfolio-page" lang={language}>
      <header className="portfolio-header" data-enter>
        <div>
          <p className="portfolio-kicker">
            {t("PORTOFOLIO MAHASISWA", "STUDENT PORTFOLIO")}
          </p>
          <h1>{t("Portofolio Digital", "Digital Portfolio")}</h1>
          <p>
            {t(
              "Satu ruang profesional untuk menampilkan pencapaian akademik dan pengalaman Anda.",
              "A professional space for your academic achievements and experience.",
            )}
          </p>
        </div>
        <LanguageSwitcher language={language} onToggle={toggleLanguage} ariaLabel={t(
            "Ubah bahasa ke Inggris",
            "Change language to Indonesian",
          )} />
      </header>
      {notice && (
        <p className="portfolio-notice" role="status">
          {notice}
        </p>
      )}
      <section
        className="portfolio-profile"
        aria-labelledby="portfolio-profile-title"
      >
        <div className="portfolio-avatar">
          {profile.photo ? (
            <img src={profile.photo} alt={profile.name} />
          ) : (
            <UserRound size={34} aria-hidden="true" />
          )}
        </div>
        <div className="portfolio-profile-main">
          <p className="portfolio-kicker">
            {t("PROFILE SHOWCASE", "PROFILE SHOWCASE")}
          </p>
          <h2 id="portfolio-profile-title">
            {profile.name ||
              t("Nama mahasiswa belum diisi", "Student name not set")}
          </h2>
          <p>
            {profile.nim || "—"} <span>•</span>{" "}
            {profile.studyProgram ||
              t("Program studi belum diisi", "Study program not set")}
          </p>
          <p className="portfolio-muted">
            {profile.faculty || t("Fakultas belum diisi", "Faculty not set")}
          </p>
        </div>
        <div className="portfolio-contact">
          <span>{profile.email || "—"}</span>
          <span>
            {profile.phone || t("Kontak belum diisi", "Contact not set")}
          </span>
        </div>
      </section>
      <section
        className="portfolio-summary"
        aria-label={t("Ringkasan pencapaian", "Achievement summary")}
      >
        {summary.map(({ label, value, tone, Icon }) => (
          <article className={`portfolio-summary-card ${tone}`} key={label}>
            <Icon size={20} aria-hidden="true" />
            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>
      <main className="portfolio-content">
        {profile.bio?.trim() && (
          <section className="portfolio-section" aria-labelledby="about-title">
            <SectionHeading
              icon={UserRound}
              title={t("Tentang Saya", "About Me")}
            />
            <p className="portfolio-about-text">{profile.bio}</p>
          </section>
        )}
        <section
          className="portfolio-section"
          aria-labelledby="achievements-title"
        >
          <SectionHeading
            icon={Award}
            title={t("Prestasi Terverifikasi", "Verified Achievements")}
            count={achievements.length}
          />
          {achievements.length ? (
            <div className="portfolio-achievement-list">
              {achievements.map((item) => (
                <article className="portfolio-achievement" key={item.id}>
                  <div>
                    <h3>{item.name}</h3>
                    <p className="portfolio-muted">
                      {item.category} · {item.level} · {item.organizer}
                    </p>
                  </div>
                  <span className="portfolio-verified">
                    <ShieldCheck size={15} />
                    Verified
                  </span>
                  <dl>
                    <div>
                      <dt>{t("Tanggal kegiatan", "Activity date")}</dt>
                      <dd>{formatDate(item.activityDate, language)}</dd>
                    </div>
                    <div>
                      <dt>{t("Penghargaan", "Award")}</dt>
                      <dd>{item.award}</dd>
                    </div>
                  </dl>
                  <Attachment
                    file={item.certificate}
                    label={t("Lihat sertifikat", "View certificate")}
                  />
                </article>
              ))}
            </div>
          ) : (
            <p className="portfolio-empty">
              {t(
                "Belum ada prestasi yang terverifikasi.",
                "No verified achievements yet.",
              )}
            </p>
          )}
        </section>
        <section className="portfolio-section" aria-labelledby="org-title">
          <SectionHeading
            icon={UsersRound}
            title={t("Pengalaman Organisasi", "Organization Experience")}
            count={organizations.length}
          />
          {organizations.length ? (
            <div className="portfolio-card-grid">
              {organizations.map((item) => (
                <article className="portfolio-info-card" key={item.id}>
                  <h3>{item.organizationName}</h3>
                  <p className="portfolio-accent">{item.position}</p>
                  <p className="portfolio-muted">
                    {formatDate(item.startDate, language)} —{" "}
                    {item.endDate
                      ? formatDate(item.endDate, language)
                      : t("Sekarang", "Present")}
                  </p>
                  {item.description && <p>{item.description}</p>}
                  <Attachment
                    file={item.documentation}
                    label={t("Lihat dokumentasi", "View documentation")}
                  />
                </article>
              ))}
            </div>
          ) : (
            <p className="portfolio-empty">
              {t(
                "Belum ada pengalaman organisasi.",
                "No organization experience yet.",
              )}
            </p>
          )}
        </section>
        <section className="portfolio-section" aria-labelledby="training-title">
          <SectionHeading
            icon={BookOpenCheck}
            title={t("Pelatihan & Seminar", "Training & Seminars")}
            count={trainings.length}
          />
          {trainings.length ? (
            <div className="portfolio-card-grid">
              {trainings.map((item) => (
                <article className="portfolio-info-card" key={item.id}>
                  <span className="portfolio-type">{item.type}</span>
                  <h3>{item.name}</h3>
                  <p className="portfolio-muted">
                    {item.organizer} · {formatDate(item.activityDate, language)}
                  </p>
                  {item.description && <p>{item.description}</p>}
                  <Attachment
                    file={item.certificate}
                    label={t("Lihat sertifikat", "View certificate")}
                  />
                </article>
              ))}
            </div>
          ) : (
            <p className="portfolio-empty">
              {t(
                "Belum ada pelatihan atau seminar.",
                "No training or seminars yet.",
              )}
            </p>
          )}
        </section>
        <section className="portfolio-actions" aria-labelledby="actions-title">
          <div>
            <SectionHeading
              icon={QrCode}
              title={t("Bagikan Portofolio", "Share Portfolio")}
            />
            <p className="portfolio-muted">
              {t(
                "Gunakan QR Code atau salin link untuk mengakses halaman portofolio ini.",
                "Use the QR Code or copy the link to access this portfolio page.",
              )}
            </p>
            <div className="portfolio-link-row">
              <input
                type="text"
                readOnly
                value={portfolioUrl}
                aria-label={t("Link portofolio", "Portfolio link")}
                onFocus={(event) => event.target.select()}
              />
              <button
                type="button"
                className={`portfolio-button portfolio-copy-button${copyState === "copied" ? " is-copied" : ""}`}
                onClick={copyPortfolioLink}
                disabled={!portfolioUrl}
              >
                {copyState === "copied" ? <Check size={17} /> : <Copy size={17} />}
                {copyState === "copied"
                  ? t("Tersalin", "Copied")
                  : t("Salin Link", "Copy Link")}
              </button>
            </div>
            {copyState === "failed" && (
              <p className="portfolio-copy-feedback" role="status">
                {t(
                  "Penyalinan gagal. Silakan pilih dan salin link secara manual.",
                  "Copy failed. Select and copy the link manually.",
                )}
              </p>
            )}
            <div className="portfolio-action-buttons">
              <button
                type="button"
                className="portfolio-button primary"
                onClick={downloadPdf}
              >
                <Download size={17} />
                {t("Download PDF", "Download PDF")}
              </button>
              <button
                type="button"
                className="portfolio-button secondary"
                onClick={printPortfolio}
              >
                <Printer size={17} />
                {t("Cetak Portofolio", "Print Portfolio")}
              </button>
            </div>
          </div>
          <div className="portfolio-qr">
            {qr ? (
              <img
                src={qr}
                alt={t(
                  "QR Code portofolio digital",
                  "Digital portfolio QR Code",
                )}
              />
            ) : (
              <QrCode size={80} />
            )}
            <span>
              {profile.nim || t("Portofolio mahasiswa", "Student portfolio")}
            </span>
          </div>
        </section>

      </main>
      <footer className="portfolio-footer"><span>Student Portfolio</span><span>{t("Portofolio publik", "Public portfolio")}</span></footer>    </div>
  );
}
