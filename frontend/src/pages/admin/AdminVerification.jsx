import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Languages,
  LoaderCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import { verificationService } from "../../services/verificationService.js";
import {
  achievementLabel,
  achievementRange,
} from "../../utils/adminAchievements.js";
import {
  submissionDate,
  verificationCopy,
} from "../../utils/verificationLanguage.js";
import VerificationReview from "../../components/verification/VerificationReview.jsx";
import VerificationSummary from "../../components/verification/VerificationSummary.jsx";
import "./admin-verification.css";

const empty = {
  items: [],
  categories: [],
  summary: null,
  total: 0,
  page: 1,
  pages: 1,
  pageSize: 8,
};

export default function AdminVerification() {
  const { language, toggleLanguage } = useLanguage();
  const text = verificationCopy(language);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [detailLoading, setDetailLoading] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const detailRequest = useRef(0);
  const invalidDates = Boolean(from && to && from > to);
  const filters = useMemo(
    () => ({ search, category, from, to, page, pageSize: 8 }),
    [search, category, from, to, page],
  );

  useEffect(
    () => () => {
      detailRequest.current += 1;
    },
    [],
  );
  useEffect(() => {
    if (invalidDates) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      verificationService
        .list(filters)
        .then((next) => {
          if (!cancelled) {
            setData(next);
            setPage(next.page);
            setFailed(false);
          }
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters, refresh, invalidDates]);

  const change = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };
  async function inspect(id) {
    const request = ++detailRequest.current;
    setDetailLoading(id);
    setNotice("");
    try {
      const result = await verificationService.detail(id);
      if (request === detailRequest.current) setSelected(result.achievement);
    } catch {
      if (request === detailRequest.current) setNotice("detailError");
    } finally {
      if (request === detailRequest.current) setDetailLoading(null);
    }
  }
  function decided(status) {
    setSelected(null);
    setNotice(status);
    setRefresh((value) => value + 1);
  }
  function resetFilters() {
    setSearch("");
    setCategory("");
    setFrom("");
    setTo("");
    setPage(1);
  }
  const hasFilters = Boolean(search || category || from || to);
  const range = achievementRange(data.page, data.pageSize, data.total);

  return (
    <div className="admin-verification-page">
      <header className="verification-page-header">
        <div className="verification-header-copy">
          <h1>{text.title}</h1>
          <p>{text.intro}</p>
        </div>
        <button
          type="button"
          className="verification-language"
          onClick={toggleLanguage}
          aria-label={
            language === "id"
              ? "Ganti bahasa ke Inggris"
              : "Switch language to Indonesian"
          }
        >
          <Languages size={18} aria-hidden="true" />
          <strong>{language === "id" ? "ID" : "EN"}</strong>
          <span>{language === "id" ? " / EN" : " / ID"}</span>
        </button>
      </header>
      {notice && (
        <div className="verification-alert verification-notice" role="status">
          <span>
            {notice === "Verified"
              ? text.successApprove
              : notice === "Rejected"
                ? text.successReject
                : text.detailError}
          </span>
          <button
            type="button"
            className="verification-icon-button"
            onClick={() => setNotice("")}
            aria-label={text.dismiss}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
      <div className="verification-bento">
        <VerificationSummary summary={data.summary} loading={loading} failed={failed} language={language} text={text} />
        <section
          className="verification-card verification-queue"
          aria-labelledby="verification-queue-title"
        >
          <div className="verification-queue-heading">
            <div>
              <h2 id="verification-queue-title">{text.queue}</h2>
              <p>{text.queueIntro}</p>
            </div>
            <span className="verification-queue-icon"><ShieldCheck size={25} aria-hidden="true" /></span>
          </div>
          <div className="verification-toolbar">
            <label className="verification-search">
              <span>{text.search}</span>
              <div>
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  maxLength={180}
                  onChange={change(setSearch)}
                  placeholder={text.search}
                />
              </div>
            </label>
            <label>
              <span>{text.category}</span>
              <div className="verification-filter-control">
                <select value={category} onChange={change(setCategory)}>
                  <option value="">{text.all}</option>
                  {["Akademik", "Non-akademik", "Penelitian", "Kompetisi", "Organisasi", "Pelatihan", "Pengabdian masyarakat"]
                    .map((item) => (
                      <option key={item} value={item}>
                        {achievementLabel(item, language)}
                      </option>
                    ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
            </label>
            <label>
              <span>{text.from}</span>
              <div className="verification-filter-control">
                <input type="date" value={from} onChange={change(setFrom)} />
                <CalendarDays size={16} aria-hidden="true" />
              </div>
            </label>
            <label>
              <span>{text.to}</span>
              <div className="verification-filter-control">
                <input
                  type="date"
                  value={to}
                  onChange={change(setTo)}
                  aria-invalid={invalidDates}
                  aria-describedby={
                    invalidDates ? "verification-date-error" : undefined
                  }
                />
                <CalendarDays size={16} aria-hidden="true" />
              </div>
            </label>
          </div>
          <div className="verification-filter-status">
            <span className="verification-status">{text.pendingOnly}</span>
            <div>
              {hasFilters && <button type="button" className="verification-text-button" onClick={resetFilters}>{text.resetFilters}</button>}
              <button type="button" className="verification-text-button" disabled={loading || invalidDates} onClick={() => setRefresh((value) => value + 1)}>
                <RotateCcw size={15} aria-hidden="true" />{text.refresh}
              </button>
            </div>
          </div>
          {invalidDates && (
            <p
              id="verification-date-error"
              className="verification-alert"
              role="alert"
            >
              {text.invalidDates}
            </p>
          )}
          <div
            className="verification-table-scroll"
            role="region"
            aria-label={text.queue}
            tabIndex={0}
            aria-busy={loading}
          >
            {loading ? (
              <div className="verification-empty verification-loading-state" role="status" aria-live="polite">
                <LoaderCircle className="verification-spinner" size={30} aria-hidden="true" />
                <span>{text.loading}</span>
              </div>
            ) : failed ? (
              <div className="verification-empty">
                <p className="verification-alert" role="alert">
                  {text.error}
                </p>
                <button
                  type="button"
                  className="verification-secondary"
                  onClick={() => setRefresh((value) => value + 1)}
                >
                  {text.retry}
                </button>
              </div>
            ) : invalidDates ? null : !data.items.length ? (
              <div className="verification-empty">
                <CheckCheck size={30} aria-hidden="true" />
                <h3>{text.empty}</h3>
                <p>{hasFilters ? text.emptyFiltered : text.emptyHint}</p>
                {hasFilters && <button type="button" className="verification-secondary" onClick={resetFilters}>{text.resetFilters}</button>}
              </div>
            ) : (
              <table className="verification-table">
                <caption className="sr-only">{text.queue}</caption>
                <thead>
                  <tr>
                    {[
                      text.achievement,
                      text.student,
                      text.category,
                      text.level,
                      text.organizer,
                      text.submitted,
                      text.status,
                      text.examination,
                    ].map((label) => (
                      <th scope="col" key={label}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td data-label={text.achievement}>
                        <strong>{item.name}</strong>
                      </td>
                      <td data-label={text.student} className="min-w-[200px]">
                        <strong className="block leading-snug">{item.studentName}</strong>
                        <span className="whitespace-nowrap block text-xs">{text.nim}: {item.nim}</span>
                      </td>
                      <td data-label={text.category}>{achievementLabel(item.category, language)}</td>
                      <td data-label={text.level}>{achievementLabel(item.level, language)}</td>
                      <td data-label={text.organizer}>{item.organizer}</td>
                      <td data-label={text.submitted}>{submissionDate(item.submittedAt, language)}</td>
                      <td data-label={text.status}>
                        <span className="verification-status">{item.status}</span>
                      </td>
                      <td data-label={text.examination}>
                        <button
                          type="button"
                          className="verification-secondary verification-detail-button whitespace-nowrap"
                          disabled={detailLoading === item.id || loading}
                          onClick={() => inspect(item.id)}
                          aria-label={`${text.inspect}: ${item.name}`}
                        >
                          {detailLoading === item.id ? <LoaderCircle className="verification-detail-spinner" size={14} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                          {text.inspect}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <footer className="verification-pagination">
            <span>
               {text.showing} {failed || invalidDates ? 0 : range.start}–{failed || invalidDates ? 0 : range.end} {text.of} {failed || invalidDates ? 0 : data.total}{" "}
              {text.submissions}
            </span>
            <div>
              <button
                type="button"
                className="verification-icon-button"
                disabled={loading || failed || invalidDates || data.page <= 1}
                onClick={() => setPage(data.page - 1)}
                aria-label={text.previous}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <strong>
                {data.page} / {data.pages}
              </strong>
              <button
                type="button"
                className="verification-icon-button"
                disabled={loading || failed || invalidDates || data.page >= data.pages}
                onClick={() => setPage(data.page + 1)}
                aria-label={text.next}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </footer>
        </section>
      </div>
      {selected && (
        <VerificationReview
          key={selected.id}
          achievement={selected}
          language={language}
          onClose={() => setSelected(null)}
          onDecided={decided}
          onReload={() => { const id = selected.id; setSelected(null); inspect(id); }}
        />
      )}
    </div>
  );
}
