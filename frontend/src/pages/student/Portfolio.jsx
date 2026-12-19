import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  ExternalLink,
  FileText,
  LoaderCircle,
  LockKeyhole,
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
  const { language, t, toggleLanguage } = useLanguage();
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState("");
  const [qr, setQr] = useState("");
  const [copyState, setCopyState] = useState("");
  const copyTimer = useRef(null);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    setNotice("");
    api(
      sharedNim ? `portfolios/${sharedNim}` : "student/portfolio",
      null,
      "GET",
    )
      .then((result) => {
        if (active) setData({ ...empty, ...result });
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(true);
        setData(empty);
        setNotice(error?.message || "");
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [sharedNim]);
  const { profile, achievements, organizations, trainings } = data;
  const isPrivate = data.visibility === "private";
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
        label: t("Prestasi terverifikasi"),
        value: achievements.length,
        tone: "dark",
        Icon: Award,
      },
      {
        label: t("Pengalaman organisasi"),
        value: organizations.length,
        tone: "lime",
        Icon: UsersRound,
      },
      {
        label: t("Pelatihan & seminar"),
        value: trainings.length,
        tone: "dark",
        Icon: BookOpenCheck,
      },
      {
        label: t("Dokumen pendukung"),
        value: [...achievements, ...organizations, ...trainings].filter(
          (item) => item.certificate || item.documentation,
        ).length,
        tone: "white",
        Icon: FileText,
      },
    ],
    [achievements, organizations, trainings, language],
  );
  function handlePrintPortfolio() {
    const originalTitle = document.title;
    const printTitle = `portofolio-${profile.nim || "mahasiswa"}`;
    const restoreTitle = () => {
      document.title = originalTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };
    document.title = printTitle;
    window.addEventListener("afterprint", restoreTitle, { once: true });
    window.print();
  }
  function printPortfolio() {
    handlePrintPortfolio();
  }
  if (loading)
    return (
      <div className="portfolio-page">
        <div className="portfolio-loading-card" role="status" aria-live="polite">
          <LoaderCircle className="portfolio-spinner" size={30} aria-hidden="true" />
          <span>{t("Memuat portofolio...")}</span>
        </div>
      </div>
    );
  if (loadError)
    return (
      <div className="portfolio-page" lang={language}>
        <div className="portfolio-unavailable" role="alert">
          <span className="portfolio-unavailable-icon">
            <LockKeyhole size={30} aria-hidden="true" />
          </span>
          <h1>{t("Portofolio tidak tersedia")}</h1>
          <p>
            {t(notice || "Portofolio ini bersifat privat atau tautannya tidak valid.")}
          </p>
          <p>
            {t("Hubungi pemilik portofolio atau minta mereka mengubah visibilitas menjadi Publik.")}
          </p>
        </div>
      </div>
    );
  return (
    <div className="portfolio-page" lang={language}>
      <header className="portfolio-header" data-enter>
        <div>
          <p className="portfolio-kicker">
            {t("PORTOFOLIO MAHASISWA")}
          </p>
          <h1>{t("Portofolio Digital")}</h1>
          <p>
            {t("Satu ruang profesional untuk menampilkan pencapaian akademik dan pengalaman Anda.")}
          </p>
        </div>
        <LanguageSwitcher language={language} onToggle={toggleLanguage} ariaLabel={t(language === "id" ? "Ubah bahasa ke Inggris" : "Ubah bahasa ke Indonesia")} />
      </header>
      {notice && (
        <p className="portfolio-notice" role="status">
          {t(notice)}
        </p>
      )}
      {isPrivate && !sharedNim && (
        <p className="portfolio-notice portfolio-private-notice" role="status">
          <LockKeyhole size={16} aria-hidden="true" />
          <span>
            {t("Portofolio Anda sedang privat. Hanya Anda yang dapat melihatnya.")}
          </span>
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
            {t("PROFILE SHOWCASE")}
          </p>
          <h2 id="portfolio-profile-title">
            {profile.name ||
              t("Nama mahasiswa belum diisi")}
          </h2>
          <p>
            {profile.nim || "—"} <span>•</span>{" "}
            {profile.studyProgram ||
              t("Program studi belum diisi")}
          </p>
          <p className="portfolio-muted">
            {profile.faculty || t("Fakultas belum diisi")}
          </p>
        </div>
        <div className="portfolio-contact">
          <span>{profile.email || "—"}</span>
          <span>
            {profile.phone || t("Kontak belum diisi")}
          </span>
        </div>
      </section>
      <section
        className="portfolio-summary"
        aria-label={t("Ringkasan pencapaian")}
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
              title={t("Tentang Saya")}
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
            title={t("Prestasi Terverifikasi")}
            count={achievements.length}
          />
          {achievements.length ? (
            <div className="portfolio-achievement-list">
              {achievements.map((item) => (
                <article className="portfolio-achievement" key={item.id}>
                  <div>
                    <h3>{item.name}</h3>
                    <p className="portfolio-muted">
                      {t(item.category)} · {t(item.level)} · {item.organizer}
                    </p>
                  </div>
                  <span className="portfolio-verified">
                    <ShieldCheck size={15} />
                    {t('Terverifikasi')}
                  </span>
                  <dl>
                    <div>
                      <dt>{t("Tanggal kegiatan")}</dt>
                      <dd>{formatDate(item.activityDate, language)}</dd>
                    </div>
                    <div>
                      <dt>{t("Penghargaan")}</dt>
                      <dd>{item.award}</dd>
                    </div>
                  </dl>
                  <Attachment
                    file={item.certificate}
                    label={t("Lihat sertifikat")}
                  />
                </article>
              ))}
            </div>
          ) : (
            <p className="portfolio-empty">
              {t("Belum ada prestasi yang terverifikasi.")}
            </p>
          )}
        </section>
        <section className="portfolio-section" aria-labelledby="org-title">
          <SectionHeading
            icon={UsersRound}
            title={t("Pengalaman Organisasi")}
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
                      : t("Sekarang")}
                  </p>
                  {item.description && <p>{item.description}</p>}
                  <Attachment
                    file={item.documentation}
                    label={t("Lihat dokumentasi")}
                  />
                </article>
              ))}
            </div>
          ) : (
            <p className="portfolio-empty">
              {t("Belum ada pengalaman organisasi.")}
            </p>
          )}
        </section>
        <section className="portfolio-section" aria-labelledby="training-title">
          <SectionHeading
            icon={BookOpenCheck}
            title={t("Pelatihan & Seminar")}
            count={trainings.length}
          />
          {trainings.length ? (
            <div className="portfolio-card-grid">
              {trainings.map((item) => (
                <article className="portfolio-info-card" key={item.id}>
                  <span className="portfolio-type">{t(item.type)}</span>
                  <h3>{item.name}</h3>
                  <p className="portfolio-muted">
                    {item.organizer} · {formatDate(item.activityDate, language)}
                  </p>
                  {item.description && <p>{item.description}</p>}
                  <Attachment
                    file={item.certificate}
                    label={t("Lihat sertifikat")}
                  />
                </article>
              ))}
            </div>
          ) : (
            <p className="portfolio-empty">
              {t("Belum ada pelatihan atau seminar.")}
            </p>
          )}
        </section>
        <section className="portfolio-actions" aria-labelledby="actions-title">
          <div>
            <SectionHeading
              icon={isPrivate ? LockKeyhole : QrCode}
              title={t("Bagikan Portofolio")}
            />
            <p className="portfolio-muted">
              {isPrivate
                ? t("Portofolio privat tidak memiliki tautan atau QR Code yang dapat dibagikan. Ubah visibilitas menjadi Publik di halaman Pengaturan untuk membagikannya.")
                : t("Gunakan QR Code atau salin link untuk mengakses halaman portofolio ini.")}
            </p>
            {!isPrivate && (
              <div className="portfolio-link-row">
                <input
                  type="text"
                  readOnly
                  value={portfolioUrl}
                  aria-label={t("Link portofolio")}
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
                    ? t("Tersalin")
                    : t("Salin Link")}
                </button>
              </div>
            )}
            {!isPrivate && copyState === "failed" && (
              <p className="portfolio-copy-feedback" role="status">
                {t("Penyalinan gagal. Silakan pilih dan salin link secara manual.")}
              </p>
            )}
            <div className="portfolio-action-buttons">
              <button
                type="button"
                className="portfolio-button primary"
                onClick={printPortfolio}
              >
                <Printer size={17} />
                {t("Cetak / Simpan PDF")}
              </button>
              <p className="portfolio-print-hint">{t('Pilih "Save as PDF" pada dialog cetak untuk menyimpan file PDF.')}</p>
            </div>
          </div>
          {!isPrivate && (
            <div className="portfolio-qr">
              {qr ? (
                <img
                  src={qr}
                  alt={t("QR Code portofolio digital")}
                />
              ) : (
                <QrCode size={80} />
              )}
              <span>
                {profile.nim || t("Portofolio mahasiswa")}
              </span>
            </div>
          )}
        </section>

      </main>
      <footer className="portfolio-footer"><span>Student Portfolio</span><span>{isPrivate ? t("Portofolio privat") : t("Portofolio publik")}</span></footer>    </div>
  );
}
