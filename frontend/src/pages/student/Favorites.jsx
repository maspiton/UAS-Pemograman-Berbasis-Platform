import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Languages,
  Search,
  UserRound,
  ExternalLink,
  LoaderCircle,
  Pause,
  Play,
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import { api } from "../../services/api.js";
import { useFavoriteCarousel } from "../../hooks/useFavoriteCarousel.js";
import "./favorites.css";

function initials(name = "") {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "M"
  );
}

export default function Favorites() {
  const { language, toggleLanguage } = useLanguage();
  const [items, setItems] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [studyProgram, setStudyProgram] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [view, setView] = useState('public');
  const railRef = useRef(null);
  const carousel = useFavoriteCarousel(
    railRef,
    items,
    loading || loadError || Boolean(confirmation),
  );
  const carouselItems =
    items.length >= 3 ? [...items, ...items, ...items] : items;
  const dialogRef = useRef(null);
  useEffect(() => {
    if (confirmation) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [confirmation]);
  const t = (id, en) => (language === "en" ? en : id);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    api(
      `student/favorites${view === 'public' ? '/discover' : ''}?${new URLSearchParams({ search, studyProgram })}`,
      null,
      "GET",
    )
      .then((result) => {
        if (active) {
          setItems(result.items || []);
          setPrograms(result.programs || []);
          setTotal(result.total || 0);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(true);
          setItems([]);
          setNotice(
            t(
               "Daftar portofolio belum dapat dimuat.",
               "Portfolios could not be loaded.",
            ),
          );
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [search, studyProgram, view]);
  function changeView(next) {
    if (removing || next === view) return;
    setView(next);
    setSearch('');
    setStudyProgram('');
  }
  async function save(item) {
    if (removing) return;
    setRemoving(item.id);
    try {
      await api('student/favorites', { nim: item.nim }, 'POST');
      setItems(current => current.map(candidate => candidate.id === item.id ? { ...candidate, isFavorite: true } : candidate));
      setTotal(value => value + 1);
      setNotice(t(`${item.name} disimpan ke favorit.`, `${item.name} was saved to favorites.`));
    } catch {
      setNotice(t('Portofolio belum dapat disimpan.', 'Portfolio could not be saved.'));
    } finally {
      setRemoving(null);
    }
  }
  function openPortfolio(item) {
    window.open(`/portfolio/${item.nim}`, "_blank", "noopener,noreferrer");
  }
  async function remove(item) {
    if (removing) return;
    setRemoving(item.id);
    try {
      await api(`student/favorites/${item.id}`, {}, "DELETE");
      setItems((current) =>
        view === 'saved'
          ? current.filter((candidate) => candidate.id !== item.id)
          : current.map(candidate => candidate.id === item.id ? { ...candidate, isFavorite: false } : candidate),
      );
      setTotal((value) => Math.max(0, value - 1));
      setNotice(
        t(
          `${item.name} dihapus dari favorit.`,
          `${item.name} was removed from favorites.`,
        ),
      );
    } catch {
      setNotice(
        t(
          "Portofolio belum dapat dihapus dari favorit.",
          "Portfolio could not be removed from favorites.",
        ),
      );
    } finally {
      setRemoving(null);
      setConfirmation(null);
    }
  }
  return (
    <div className="favorites-page" lang={language}>
      <header className="favorites-header" data-enter>
        <div>
          <h1>{t("Portofolio Favorit", "Favorite Portfolios")}</h1>
          <p>
            {t(
              "Simpan dan akses kembali portofolio mahasiswa yang menginspirasi perjalanan akademik Anda.",
              "Save and revisit student portfolios that inspire your academic journey.",
            )}
          </p>
        </div>
        <button
          type="button"
          className="favorites-language"
          onClick={toggleLanguage}
          aria-label={t(
            "Ubah bahasa ke Inggris",
            "Change language to Indonesian",
          )}
        >
          <Languages size={17} />
          <span className={language === "id" ? "active" : ""}>ID</span>
          <span>/</span>
          <span className={language === "en" ? "active" : ""}>EN</span>
        </button>
      </header>
      {notice && (
        <p className="favorites-notice" role="status">
          {notice}
        </p>
      )}
      <button type="button" className="favorites-summary" disabled={Boolean(removing)} onClick={() => changeView(view === 'saved' ? 'public' : 'saved')} aria-pressed={view === 'saved'} aria-controls="favorites-library">
        <Heart size={23} aria-hidden="true" />
        <span className="favorites-summary-count">
          <strong>{total}</strong>
          <span>{t("Portofolio tersimpan", "Saved portfolios")}</span>
        </span>
        <span className="favorites-summary-note">{view === 'saved' ? t('Jelajahi portofolio publik', 'Explore public portfolios') : t('Lihat koleksi pribadi Anda', 'View your personal collection')}</span>
      </button>
      <section id="favorites-library" className="favorites-library" aria-labelledby="favorites-title">
        <div className="favorites-tabs" role="group" aria-label={t('Tampilan portofolio', 'Portfolio view')}>
          <button type="button" disabled={Boolean(removing)} aria-pressed={view === 'public'} onClick={() => changeView('public')}>{t('Portofolio publik', 'Public portfolios')}</button>
          <button type="button" disabled={Boolean(removing)} aria-pressed={view === 'saved'} onClick={() => changeView('saved')}>{t('Portofolio tersimpan', 'Saved portfolios')}</button>
        </div>
        <div className="favorites-section-head">
          <div>
            <h2 id="favorites-title">
              {view === 'public' ? t('Portofolio Mahasiswa Publik', 'Public Student Portfolios') : t("Mahasiswa Favorit", "Favorite Students")}
            </h2>
            <p>
              {t(
                view === 'public' ? 'Jelajahi portofolio mahasiswa lain dan klik love untuk menyimpannya.' : 'Temukan kembali pencapaian dan perjalanan mereka.',
                view === 'public' ? 'Explore other students’ portfolios and click the heart to save them.' : 'Rediscover their achievements and journey.',
              )}
            </p>
          </div>
          <div className="favorites-nav">
            <button
              type="button"
              className="favorites-autoplay"
              onClick={carousel.toggle}
              disabled={items.length < 3 || loading || carousel.reducedMotion}
              aria-pressed={items.length >= 3 && carousel.enabled && !carousel.reducedMotion}
              title={
                carousel.reducedMotion
                  ? t(
                      "Gerakan otomatis nonaktif sesuai preferensi perangkat",
                      "Automatic motion disabled by device preference",
                    )
                  : undefined
              }
              aria-label={
                carousel.enabled
                  ? t("Jeda gerakan otomatis", "Pause automatic scrolling")
                  : t("Aktifkan gerakan otomatis", "Enable automatic scrolling")
              }
            >
              {items.length >= 3 && carousel.enabled && !carousel.reducedMotion ? (
                <Pause size={18} aria-hidden="true" />
              ) : (
                <Play size={18} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => carousel.move(-1)}
              disabled={items.length < 2 || loading}
              aria-label={t("Geser ke kiri", "Scroll left")}
            >
              <ChevronLeft size={19} />
            </button>
            <button
              type="button"
              onClick={() => carousel.move(1)}
              disabled={items.length < 2 || loading}
              aria-label={t("Geser ke kanan", "Scroll right")}
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>
        <div className="favorites-filters">
          <label>
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">
              {t("Cari mahasiswa", "Search student")}
            </span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t(
                "Cari nama atau NIM mahasiswa",
                "Search name or student ID",
              )}
            />
          </label>
          <label>
            <span className="sr-only">
              {t("Filter program studi", "Filter study program")}
            </span>
            <div className="favorite-select-control"><select
              value={studyProgram}
              onChange={(event) => setStudyProgram(event.target.value)}
            >
              <option value="">
                {t("Semua program studi", "All study programs")}
              </option>
              {programs.map((program) => (
                <option value={program} key={program}>
                  {program}
                </option>
              ))}
            </select><ChevronDown size={16} aria-hidden="true" /></div>
          </label>
        </div>
        {loadError ? (
          <p role="alert" className="favorites-empty">
            {t(
              "Daftar tidak tersedia. Muat ulang halaman untuk mencoba lagi.",
              "List unavailable. Reload the page to try again.",
            )}
          </p>
        ) : loading ? (
          <div className="favorites-loading-card" role="status" aria-live="polite">
            <LoaderCircle className="favorites-spinner" size={30} aria-hidden="true" />
            <span>{t("Memuat portofolio...", "Loading portfolios...")}</span>
          </div>
        ) : items.length ? (
          <div
            className="favorites-rail"
            ref={railRef}
            {...carousel.handlers}
            role="region"
            aria-roledescription={t("carousel", "carousel")}
            aria-label={t(
              "Portofolio mahasiswa",
              "Student portfolios",
            )}
          >
            {carouselItems.map((item, index) => (
              <article
                className="favorite-card"
                key={`${item.id}-${index}`}
                aria-hidden={
                  items.length >= 3 &&
                  (index < items.length || index >= items.length * 2)
                    ? true
                    : undefined
                }
              >
                <div className="favorite-card-top">
                  <div className="favorite-avatar">
                    {item.photo ? (
                      <img src={item.photo} alt={item.name} />
                    ) : (
                      <span aria-hidden="true">{initials(item.name)}</span>
                    )}
                  </div>
                  <span className="favorite-achievement">
                    <strong>{item.verifiedAchievements}</strong>
                    {t(" prestasi terverifikasi", " verified achievements")}
                  </span>
                </div>
                <div className="favorite-card-body">
                  <h3>{item.name}</h3>
                  <p>{item.nim}</p>
                  <p className="favorite-program">
                    {item.studyProgram ||
                      t("Program studi belum diisi", "Study program not set")}
                  </p>
                </div>
                <div className="favorite-card-actions">
                  <button
                    type="button"
                    className="favorite-view"
                    tabIndex={
                      items.length >= 3 &&
                      (index < items.length || index >= items.length * 2)
                        ? -1
                        : 0
                    }
                    onClick={() => openPortfolio(item)}
                  >
                    <ExternalLink size={15} />
                    {t("Lihat Portofolio", "View Portfolio")}
                  </button>
                  <button
                    type="button"
                    className="favorite-remove"
                    tabIndex={
                      items.length >= 3 &&
                      (index < items.length || index >= items.length * 2)
                        ? -1
                        : 0
                    }
                    onClick={() => view === 'saved' || item.isFavorite ? setConfirmation(item) : save(item)}
                    disabled={Boolean(removing)}
                    aria-pressed={view === 'saved' || Boolean(item.isFavorite)}
                    aria-label={`${view === 'saved' || item.isFavorite ? t('Hapus favorit', 'Remove favorite') : t('Simpan favorit', 'Save favorite')}: ${item.name}`}
                  >
                    <Heart size={16} fill={view === 'saved' || item.isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
                    {view === 'saved' || item.isFavorite ? t('Tersimpan', 'Saved') : t('Simpan Favorit', 'Save Favorite')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="favorites-empty">
            <span className="favorites-empty-icon">
              <UserRound size={30} />
            </span>
            <h3>
              {search || studyProgram
                ? t("Portofolio tidak ditemukan", "No portfolios found")
                : t(
                    view === 'public' ? 'Belum ada portofolio publik' : 'Belum ada portofolio favorit',
                    view === 'public' ? 'No public portfolios yet' : 'No favorite portfolios yet',
                  )}
            </h3>
            <p>
              {search || studyProgram
                ? t(
                    "Coba gunakan kata kunci atau filter lain.",
                    "Try another search term or filter.",
                  )
                : t(
                    view === 'public' ? 'Portofolio mahasiswa lain akan muncul setelah diatur menjadi publik.' : 'Klik love pada portofolio publik untuk menyimpannya di sini.',
                    view === 'public' ? 'Other students’ portfolios will appear once they are made public.' : 'Click the heart on a public portfolio to save it here.',
                  )}
            </p>
          </div>
        )}
      </section>
      <dialog
        ref={dialogRef}
        className="favorites-confirm"
        onCancel={(event) => {
          if (removing) event.preventDefault();
        }}
        onClose={() => setConfirmation(null)}
        aria-labelledby="favorite-confirm-title"
      >
        <h2 id="favorite-confirm-title">
          {t("Hapus dari favorit?", "Remove from favorites?")}
        </h2>
        <p>
          {confirmation?.name} —{" "}
          {t(
            "Portofolio ini akan dihapus dari koleksi Anda.",
            "This portfolio will be removed from your collection.",
          )}
        </p>
        <div>
          <button
            type="button"
            disabled={Boolean(removing)}
            onClick={() => setConfirmation(null)}
          >
            {t("Batal", "Cancel")}
          </button>
          <button
            type="button"
            disabled={Boolean(removing)}
            onClick={() => confirmation && remove(confirmation)}
          >
            {removing
              ? t("Menghapus...", "Removing...")
              : t("Hapus Favorit", "Remove Favorite")}
          </button>
        </div>
      </dialog>
    </div>
  );
}
