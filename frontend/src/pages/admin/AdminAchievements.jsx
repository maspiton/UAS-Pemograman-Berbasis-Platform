import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  Award,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Image,
  Languages,
  ShieldCheck,
  Trophy,
  UserRound,
  X,
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import { adminAchievementService } from "../../services/adminAchievementService.js";
import { programsForFaculty } from "../../utils/academicPrograms.js";
import {
  achievementDate,
  achievementLabel,
  achievementRange,
  attachmentBlob,
  decadeYears,
} from "../../utils/adminAchievements.js";
import "./admin-achievements.css";

const PAGE_SIZE = 8;
const EMPTY_DATA = {
  items: [],
  total: 0,
  pages: 1,
  page: 1,
  pageSize: PAGE_SIZE,
  summary: {},
  categories: [],
  years: [],
};

const copy = {
  id: {
    title: "Data Prestasi",
    description:
      "Pantau seluruh prestasi mahasiswa dan periksa dokumen pendukung dalam satu ruang kerja.",
    summary: [
      "Total prestasi",
      "Terverifikasi",
      "Menunggu verifikasi",
      "Ditolak",
      "Kategori prestasi",
    ],
    search: "Cari nama prestasi, mahasiswa, atau NIM",
    allCategories: "Semua kategori",
    allPrograms: "Semua program studi",
    allYears: "Semua tahun",
    previousDecade: "Dekade sebelumnya",
    nextDecade: "Dekade berikutnya",
    newest: "Terbaru",
    oldest: "Terlama",
    name: "Nama prestasi",
    student: "Nama mahasiswa",
    list: "Daftar prestasi",
    listDescription:
      "Gunakan pencarian dan filter untuk menemukan data yang perlu diperiksa.",
    achievement: "Prestasi",
    studentCol: "Mahasiswa",
    nim: "NIM",
    category: "Kategori",
    level: "Tingkat",
    organizer: "Penyelenggara",
    year: "Tahun",
    award: "Peringkat / penghargaan",
    status: "Status",
    action: "Aksi",
    details: "Lihat detail",
    noData: "Data prestasi tidak ditemukan",
    noDataDescription: "Coba ubah kata kunci atau filter yang digunakan.",
    showing: "Menampilkan",
    of: "dari",
    records: "prestasi",
    previous: "Halaman sebelumnya",
    next: "Halaman berikutnya",
    detail: "Detail prestasi",
    identity: "Identitas prestasi",
    descriptionLabel: "Deskripsi kegiatan",
    date: "Tanggal kegiatan",
    attachments: "Dokumen pendukung",
    certificate: "Sertifikat",
    documentation: "Foto dokumentasi",
    open: "Buka",
    download: "Unduh",
    unavailable: "Belum tersedia",
    close: "Tutup",
    loading: "Memuat data prestasi...",
    error: "Data prestasi belum dapat dimuat. Coba lagi.",
    retry: "Coba lagi",
    documentError: "Dokumen tidak dapat dibuka.",
  },
  en: {
    title: "Achievement Data",
    description:
      "Monitor student achievements and review supporting documents in one workspace.",
    summary: [
      "Total achievements",
      "Verified",
      "Awaiting verification",
      "Rejected",
      "Achievement categories",
    ],
    search: "Search achievement, student, or student ID",
    allCategories: "All categories",
    allPrograms: "All study programs",
    allYears: "All years",
    previousDecade: "Previous decade",
    nextDecade: "Next decade",
    newest: "Newest",
    oldest: "Oldest",
    name: "Achievement name",
    student: "Student name",
    list: "Achievement list",
    listDescription: "Use search and filters to find records that need review.",
    achievement: "Achievement",
    studentCol: "Student",
    nim: "Student ID",
    category: "Category",
    level: "Level",
    organizer: "Organizer",
    year: "Year",
    award: "Rank / award",
    status: "Status",
    action: "Action",
    details: "View details",
    noData: "No achievements found",
    noDataDescription: "Try changing the search term or filters.",
    showing: "Showing",
    of: "of",
    records: "achievements",
    previous: "Previous page",
    next: "Next page",
    detail: "Achievement details",
    identity: "Achievement identity",
    descriptionLabel: "Activity description",
    date: "Activity date",
    attachments: "Supporting documents",
    certificate: "Certificate",
    documentation: "Documentation photos",
    open: "Open",
    download: "Download",
    unavailable: "Not available",
    close: "Close",
    loading: "Loading achievement data...",
    error: "Achievement data could not be loaded. Try again.",
    retry: "Try again",
    documentError: "The document could not be opened.",
  },
};

function Status({ value, language }) {
  const labels =
    language === "en"
      ? { Verified: "Verified", Pending: "Pending", Rejected: "Rejected" }
      : { Verified: "Terverifikasi", Pending: "Menunggu", Rejected: "Ditolak" };
  return (
    <span
      className={`achievement-status status-${String(value).toLowerCase()}`}
    >
      <span aria-hidden="true" />
      {labels[value] || value || "—"}
    </span>
  );
}

function SummaryCard({ tone, icon: Icon, label, value }) {
  return (
    <article className={`achievement-summary-card ${tone}`}>
      <span className="achievement-summary-icon">
        <Icon size={20} aria-hidden="true" />
      </span>
      <div>
        <p>{label}</p>
        <strong>{Number(value || 0).toLocaleString()}</strong>
      </div>
    </article>
  );
}

function Attachment({ file, label, language, onError }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!file) return undefined;
    try {
      const nextUrl = URL.createObjectURL(attachmentBlob(file));
      setUrl(nextUrl);
      return () => URL.revokeObjectURL(nextUrl);
    } catch {
      onError();
      return undefined;
    }
  }, [file, onError]);
  if (!file || !url)
    return (
      <div className="achievement-attachment-empty">
        <FileText size={18} aria-hidden="true" />
        {file ? copy[language].documentError : copy[language].unavailable}
      </div>
    );
  const image = file.type.startsWith("image/");
  return (
    <div className="achievement-attachment">
      <div className="achievement-attachment-preview">
        {failed ? (
          <p className="achievement-document-alert" role="status">
            {copy[language].documentError}
          </p>
        ) : image ? (
          <img
            src={url}
            alt={label}
            onError={() => {
              setFailed(true);
              onError();
            }}
          />
        ) : (
          <object data={url} type="application/pdf" aria-label={label}>
            <p>
              {language === "en"
                ? "Open the PDF to view its contents."
                : "Buka PDF untuk melihat isinya."}
            </p>
          </object>
        )}
      </div>
      <div className="achievement-attachment-meta">
        <strong>{file.name}</strong>
        <div>
          <a href={url} target="_blank" rel="noopener noreferrer">
            {copy[language].open}
          </a>
          <a href={url} download={file.name}>
            <Download size={14} aria-hidden="true" />
            {copy[language].download}
          </a>
        </div>
      </div>
    </div>
  );
}

function DetailDialog({ achievement, language, onClose, onError }) {
  const ref = useRef(null);
  const [documentFailed, setDocumentFailed] = useState(false);
  const text = copy[language];
  const handleDocumentError = useCallback(() => {
    setDocumentFailed(true);
    onError();
  }, [onError]);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="achievement-admin-dialog"
      aria-labelledby="admin-achievement-detail"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="achievement-dialog-shell">
        <header className="achievement-dialog-header">
          <div>
            <p>{text.detail}</p>
            <h2 id="admin-achievement-detail">{achievement.name}</h2>
          </div>
          <button
            type="button"
            className="achievement-close"
            onClick={onClose}
            aria-label={text.close}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </header>
        <p className="achievement-document-alert" role="status">
          {documentFailed
            ? text.documentError
            : language === "en"
              ? "Achievement details opened. Review the information and supporting documents below."
              : "Detail prestasi dibuka. Periksa informasi dan dokumen pendukung di bawah."}
        </p>
        <div className="achievement-detail-status">
          <Status value={achievement.status} language={language} />
          <span>{achievement.nim}</span>
        </div>
        <div className="achievement-detail-bento">
          <section className="achievement-detail-section achievement-student-card">
            <h3>{text.studentCol}</h3>
            <UserRound size={28} aria-hidden="true" />
            <p className="achievement-student-detail-name">
              {achievement.studentName}
            </p>
            <p className="achievement-description">
              {text.nim}: {achievement.nim}
            </p>
          </section>
          <section className="achievement-detail-section achievement-information-card">
            <h3>{text.identity}</h3>
            <dl className="achievement-detail-grid">
              <div>
                <dt>{text.category}</dt>
                <dd>{achievementLabel(achievement.category, language)}</dd>
              </div>
              <div>
                <dt>{text.level}</dt>
                <dd>{achievementLabel(achievement.level, language)}</dd>
              </div>
              <div>
                <dt>{text.organizer}</dt>
                <dd>{achievement.organizer}</dd>
              </div>
              <div>
                <dt>{text.date}</dt>
                <dd>{achievementDate(achievement.activityDate, language)}</dd>
              </div>
              <div>
                <dt>{text.award}</dt>
                <dd>{achievement.award}</dd>
              </div>
            </dl>
          </section>
          <section className="achievement-detail-section achievement-description-card">
            <h3>{text.descriptionLabel}</h3>
            <p className="achievement-description">
              {achievement.description || text.unavailable}
            </p>
          </section>
          <section className="achievement-detail-section achievement-documents-card">
            <h3>{text.attachments}</h3>
            <div className="achievement-attachments">
              <div>
                <h4>
                  <FileText size={16} aria-hidden="true" />
                  {text.certificate}
                </h4>
                <Attachment
                  file={achievement.certificate}
                  label={text.certificate}
                  language={language}
                  onError={handleDocumentError}
                />
              </div>
              <div>
                <h4>
                  <Image size={16} aria-hidden="true" />
                  {text.documentation}
                </h4>
                <div className="achievement-photo-list">
                  {achievement.photos?.length ? (
                    achievement.photos.map((photo, index) => (
                      <Attachment
                        key={`${photo.name}-${index}`}
                        file={photo}
                        label={`${text.documentation} ${index + 1}`}
                        language={language}
                        onError={handleDocumentError}
                      />
                    ))
                  ) : (
                    <div className="achievement-attachment-empty">
                      <Image size={18} aria-hidden="true" />
                      {text.unavailable}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
        <footer className="achievement-dialog-footer">
          <button
            type="button"
            className="achievement-secondary-button"
            onClick={onClose}
          >
            {text.close}
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export default function AdminAchievements() {
  const { language, toggleLanguage } = useLanguage();
  const text = copy[language];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [studyProgram, setStudyProgram] = useState("");
  const [year, setYear] = useState("");
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const [yearDecade, setYearDecade] = useState(() => Math.floor(new Date().getFullYear() / 10) * 10);
  const yearPickerRef = useRef(null);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [detailLoading, setDetailLoading] = useState(false);
  const detailRequest = useRef(0);
  useEffect(
    () => () => {
      detailRequest.current += 1;
    },
    [],
  );
  useEffect(() => {
    if (!yearPickerOpen) return undefined;
    const close = (event) => {
      if (!yearPickerRef.current?.contains(event.target)) setYearPickerOpen(false);
    };
    const escape = (event) => event.key === "Escape" && setYearPickerOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [yearPickerOpen]);
  const filters = useMemo(
    () => ({ search: query, category, studyProgram, year, sort, page, pageSize: PAGE_SIZE }),
    [query, category, studyProgram, year, sort, page],
  );
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      adminAchievementService
        .list(filters)
        .then((next) => {
          if (!cancelled) {
            setData(next);
            setPage(next.page);
            setError(false);
          }
        })
        .catch(() => {
          if (!cancelled) setError(true);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, refresh]);
  const change = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const documentError = useCallback(
    () => setNotice(copy[language].documentError),
    [language],
  );
  const openDetail = async (id) => {
    const request = ++detailRequest.current;
    setDetailLoading(true);
    try {
      const result = await adminAchievementService.detail(id);
      if (request === detailRequest.current) setSelected(result.achievement);
    } catch {
      if (request === detailRequest.current) setNotice(text.error);
    } finally {
      if (request === detailRequest.current) setDetailLoading(false);
    }
  };
  const range = achievementRange(
    data.page || page,
    data.pageSize || PAGE_SIZE,
    data.total || 0,
  );
  const summaryCards = [
    {
      icon: Trophy,
      tone: "dark",
      value: data.summary?.total,
      label: text.summary[0],
    },
    {
      icon: ShieldCheck,
      tone: "lime",
      value: data.summary?.Verified,
      label: text.summary[1],
    },
    {
      icon: CalendarDays,
      tone: "white",
      value: data.summary?.Pending,
      label: text.summary[2],
    },
    {
      icon: Award,
      tone: "dark",
      value: data.summary?.Rejected,
      label: text.summary[3],
    },
    {
      icon: FileText,
      tone: "lime",
      value: data.summary?.categories,
      label: text.summary[4],
    },
  ];
  return (
    <div className="admin-achievements-page">
      <header className="admin-achievements-header">
        <div>
          <p className="admin-achievements-eyebrow">
            {language === "en" ? "Data management" : "Manajemen data"}
          </p>
          <h1>{text.title}</h1>
          <p>{text.description}</p>
        </div>
        <button
          type="button"
          className="admin-achievements-language"
          onClick={toggleLanguage}
          aria-label={
            language === "en"
              ? "Switch language to Indonesian"
              : "Ganti bahasa ke Inggris"
          }
        >
          <Languages size={18} aria-hidden="true" />
          <span className={language === "id" ? "is-active" : ""}>ID</span>
          <span aria-hidden="true">/</span>
          <span className={language === "en" ? "is-active" : ""}>EN</span>
        </button>
      </header>
      {notice && (
        <div className="admin-achievements-notice" role="status">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label={text.close}
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      )}
      <section className="achievement-summary-grid" aria-label={text.title}>
        {summaryCards.map((card, index) => (
          <SummaryCard key={index} {...card} />
        ))}
      </section>
      <section
        className="achievement-admin-panel"
        aria-labelledby="achievement-list-title"
      >
        <div className="achievement-panel-heading">
          <div>
            <h2 id="achievement-list-title">{text.list}</h2>
            <p>{text.listDescription}</p>
          </div>
          <Trophy size={22} aria-hidden="true" />
        </div>
        <div className="achievement-toolbar">
          <label className="admin-achievement-search">
            <span className="sr-only">{text.search}</span>
            <input
              value={query}
              onChange={(event) => change(setQuery)(event.target.value)}
              placeholder={text.search}
            />
          </label>
          <label className="achievement-select achievement-select-chevron">
            <span className="sr-only">{text.allPrograms}</span>
            <select value={studyProgram} onChange={(event) => change(setStudyProgram)(event.target.value)}>
              <option value="">{text.allPrograms}</option>
              {programsForFaculty("Fakultas Sains dan Teknologi").map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </label>
          <label className="achievement-select achievement-select-chevron">
            <span className="sr-only">{text.category}</span>
            <select
              value={category}
              onChange={(event) => change(setCategory)(event.target.value)}
            >
              <option value="">{text.allCategories}</option>
              {data.categories?.map((item) => (
                <option key={item} value={item}>
                  {achievementLabel(item, language)}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </label>
          <div className="year-picker" ref={yearPickerRef}>
            <button type="button" className="achievement-select year-picker-trigger" aria-expanded={yearPickerOpen} onClick={() => { setYearPickerOpen((open) => !open); setYearDecade(Math.floor(Number(year || new Date().getFullYear()) / 10) * 10); }}>
              <CalendarDays size={16} aria-hidden="true" />
              <span>{year || text.allYears}</span><ChevronDown size={16} aria-hidden="true" />
            </button>
            {yearPickerOpen && <div className="year-picker-popover" role="dialog" aria-label={text.year}>
              <div className="year-picker-heading"><button type="button" aria-label={text.previousDecade} disabled={yearDecade <= 1900} onClick={() => setYearDecade((value) => Math.max(1900, value - 10))}>‹</button><strong>{yearDecade}–{yearDecade + 9}</strong><button type="button" aria-label={text.nextDecade} onClick={() => setYearDecade((value) => value + 10)}>›</button></div>
              <div className="year-picker-grid">{decadeYears(yearDecade, new Date().getFullYear()).map((item) => <button type="button" key={item} className={`${item === year ? "is-selected" : ""} ${item === String(new Date().getFullYear()) ? "is-current" : ""}`} aria-label={item} onClick={() => { change(setYear)(item); setYearPickerOpen(false); }}>{item}</button>)}</div>
              <button type="button" className="year-picker-reset" onClick={() => { change(setYear)(""); setYearPickerOpen(false); }}>{text.allYears}</button>
            </div>}
          </div>
          <label className="achievement-select">
            <span className="sr-only">
              {language === "en" ? "Sort achievements" : "Urutkan prestasi"}
            </span>
            <select
              value={sort}
              onChange={(event) => change(setSort)(event.target.value)}
            >
              <option value="newest">{text.newest}</option>
              <option value="oldest">{text.oldest}</option>
            </select>
            <ArrowDownUp size={16} aria-hidden="true" />
          </label>
        </div>
        <div className="achievement-table-wrap" aria-busy={loading}>
          {loading ? (
            <div className="achievement-table-state" role="status">
              {text.loading}
            </div>
          ) : error ? (
            <div className="achievement-table-state">
              <p className="achievement-document-alert" role="alert">
                {text.error}
              </p>
              <button
                type="button"
                className="achievement-secondary-button"
                onClick={() => setRefresh((current) => current + 1)}
              >
                {text.retry}
              </button>
            </div>
          ) : data.items?.length ? (
            <table className="admin-achievement-table">
              <caption className="sr-only">{text.list}</caption>
              <thead>
                <tr>
                  <th scope="col">{text.achievement}</th>
                  <th scope="col">{text.studentCol}</th>
                  <th scope="col">{text.category}</th>
                  <th scope="col">{text.level}</th>
                  <th scope="col">{text.organizer}</th>
                  <th scope="col">{text.year}</th>
                  <th scope="col">{text.award}</th>
                  <th scope="col">{text.status}</th>
                  <th scope="col">{text.action}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                    </td>
                    <td>
                      <span className="achievement-student-text">
                        <strong>{item.studentName}</strong>
                        <small>
                            {text.nim}: {item.nim}
                        </small>
                        <small className="achievement-student-program">
                          {item.study_program || item.studyProgram || "—"}
                        </small>
                      </span>
                    </td>
                    <td>{achievementLabel(item.category, language)}</td>
                    <td>{achievementLabel(item.level, language)}</td>
                    <td>{item.organizer}</td>
                    <td>{item.activityDate?.slice(0, 4) || "—"}</td>
                    <td>{item.award}</td>
                    <td>
                      <Status value={item.status} language={language} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="achievement-detail-button"
                        disabled={detailLoading}
                        onClick={() => openDetail(item.id)}
                        aria-label={`${text.details}: ${item.name}`}
                      >
                        <Eye size={16} aria-hidden="true" />
                        {text.details}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="achievement-table-state">
              <Trophy size={30} aria-hidden="true" />
              <h3>{text.noData}</h3>
              <p>{text.noDataDescription}</p>
            </div>
          )}
        </div>
        <div className="achievement-pagination">
          <span>
            {text.showing} {range.start}–{range.end} {text.of} {data.total || 0}{" "}
            {text.records}
          </span>
          <div>
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              aria-label={text.previous}
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <strong>
              {data.page || page} / {data.pages || 1}
            </strong>
            <button
              type="button"
              disabled={page >= (data.pages || 1) || loading}
              onClick={() => setPage((current) => current + 1)}
              aria-label={text.next}
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
      {selected && (
        <DetailDialog
          achievement={selected}
          language={language}
          onClose={() => setSelected(null)}
          onError={documentError}
        />
      )}
    </div>
  );
}
