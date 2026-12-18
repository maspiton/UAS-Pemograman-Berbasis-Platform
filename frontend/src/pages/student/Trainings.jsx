import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Languages,
  LoaderCircle,
  Plus,
  Search,
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import { api } from "../../services/api.js";
import { emptyTraining, isTrainingUpcoming, trainingTypes } from "../../utils/studentTrainings.js";
import { trainingText } from "../../utils/trainingLanguage.js";
import TrainingCard from "../../components/trainings/TrainingCard.jsx";
import TrainingDialog from "../../components/trainings/TrainingDialog.jsx";
import TrainingForm from "../../components/trainings/TrainingForm.jsx";
import TrainingDetail from "../../components/trainings/TrainingDetail.jsx";
import YearPicker from "../../components/common/YearPicker.jsx";
import "./trainings.css";

const initialFilters = { search: "", type: "", year: "", page: 1 };
const summaryCards = [
  {
    key: "total",
    label: "Total kegiatan",
    note: "Seluruh riwayat dan agenda",
    tone: "dark",
    Icon: BookOpen,
  },
  {
    key: "attended",
    label: "Telah diikuti",
    note: "Kegiatan hingga hari ini",
    tone: "lime",
    Icon: CheckCheck,
  },
  {
    key: "upcoming",
    label: "Akan datang",
    note: "Agenda belajar berikutnya",
    tone: "white",
    Icon: CalendarClock,
  },
];

export default function Trainings() {
  const { language, toggleLanguage } = useLanguage();
  const t = (text) => trainingText(language, text);
  const [filters, setFilters] = useState(initialFilters);
  const [search, setSearch] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState(null);
  const [reload, setReload] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [opening, setOpening] = useState(null);
  const [dialogError, setDialogError] = useState("");
  const requestRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(
      () =>
        setFilters((current) =>
          current.search === search ? current : { ...current, search, page: 1 },
        ),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    api(`student/trainings?${new URLSearchParams(filters)}`, null, "GET")
      .then((result) => {
        if (active) setData({ ...result, items: (result.items || []).map(item => ({ ...item, upcoming: isTrainingUpcoming(item.activityDate) })) });
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, reload]);
  useEffect(
    () => () => {
      requestRef.current += 1;
    },
    [],
  );

  function close() {
    if (!busy && !processing) {
      setDialog(null);
      setDialogError("");
    }
  }
  function add() {
    requestRef.current += 1;
    setOpening(null);
    setNotice(null);
    setDialogError("");
    setDialog({ mode: "form", item: emptyTraining });
  }
  function filter(event) {
    setFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value,
      page: 1,
    }));
  }
  function reset() {
    setSearch("");
    setFilters(initialFilters);
  }
  async function open(item, mode) {
    const request = ++requestRef.current;
    setOpening(item.id);
    setNotice(null);
    setDialogError("");
    try {
      const { training } = await api(
        `student/trainings/${item.id}`,
        null,
        "GET",
      );
      if (requestRef.current === request) setDialog({ mode, item: training });
    } catch {
      if (requestRef.current === request)
        setNotice({
          error: true,
          message: "Permintaan gagal. Silakan coba lagi.",
        });
    } finally {
      if (requestRef.current === request) setOpening(null);
    }
  }
  async function save(draft) {
    setBusy(true);
    try {
      const id = dialog.item?.id;
      await api(
        `student/trainings${id ? `/${id}` : ""}`,
        draft,
        id ? "PUT" : "POST",
      );
      setDialog(null);
      setNotice({ message: "Kegiatan berhasil disimpan." });
      setReload((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (busy) return;
    setBusy(true);
    setDialogError("");
    try {
      await api(`student/trainings/${dialog.item.id}`, {}, "DELETE");
      setDialog(null);
      setNotice({ message: "Kegiatan berhasil dihapus." });
      setReload((value) => value + 1);
    } catch {
      setDialogError("Permintaan gagal. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  const filtered = !!(filters.search || filters.type || filters.year);
  const title =
    dialog?.mode === "delete"
      ? "Hapus kegiatan ini?"
      : dialog?.mode === "detail"
        ? "Detail Kegiatan"
        : dialog?.item?.id
          ? "Edit Kegiatan"
          : "Tambah Kegiatan";

  return (
    <div className="student-trainings" lang={language}>
      <header className="training-header" data-enter>
        <div>
          <h1>{t("Pelatihan & Seminar")}</h1>
          <p>
            {t(
              "Catat kegiatan belajar, simpan sertifikat, dan kelola agenda Anda.",
            )}
          </p>
        </div>
        <button
          type="button"
          className="training-button training-language"
          onClick={toggleLanguage}
          aria-label={
            language === "id"
              ? "Ubah bahasa ke Inggris"
              : "Change language to Indonesian"
          }
        >
          <Languages size={18} />
          <span lang="id" className={language === "id" ? "is-active" : ""}>
            ID
          </span>
          <span aria-hidden="true">/</span>
          <span lang="en" className={language === "en" ? "is-active" : ""}>
            EN
          </span>
        </button>
      </header>
      <div className="training-summary" aria-label={t("Ringkasan kegiatan")}>
        {summaryCards.map(({ key, label, note, tone, Icon }) => (
          <div
            className={`training-summary-card training-summary-${tone}`}
            key={key}
          >
            <div className="training-summary-top">
              <span>{t(label)}</span>
              <span className="training-summary-icon">
                <Icon size={21} strokeWidth={1.7} aria-hidden="true" />
              </span>
            </div>
            <strong>
              {loadError || loading ? "—" : (data?.summary?.[key] ?? "—")}
            </strong>
            <p>{t(note)}</p>
          </div>
        ))}
      </div>
      {notice && (
        <p
          className="training-alert training-notice"
          role={notice.error ? "alert" : "status"}
        >
          {t(notice.message)}
        </p>
      )}
      <section
        className="training-list"
        aria-labelledby="training-list-title"
        aria-busy={loading}
      >
        <div className="training-list-heading">
          <div>
            <h2 id="training-list-title">{t("Daftar kegiatan")}</h2>
            <p>
              {t("Kelola pelatihan dan seminar Anda.")}{" "}
              <span>
                {!loading && !loadError
                  ? `${data?.total ?? 0} ${t("kegiatan")}`
                  : ""}
              </span>
            </p>
          </div>
          <button
            type="button"
            className="training-button training-primary"
            onClick={add}
          >
            <Plus size={18} />
            {t("Tambah Kegiatan")}
          </button>
        </div>
        <div className="training-filters">
          <div className="training-field training-search">
            <label htmlFor="training-search">{t("Cari kegiatan")}</label>
            <div>
              <Search size={18} aria-hidden="true" />
              <input
                id="training-search"
                type="search"
                value={search}
                maxLength={180}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("Nama kegiatan atau penyelenggara")}
              />
            </div>
          </div>
          {[
            {
              name: "type",
              label: "Jenis kegiatan",
              all: "Semua jenis",
              values: trainingTypes,
            },
            {
              name: "year",
              label: "Tahun pelaksanaan",
              all: "Semua tahun",
              values: data?.years || [],
            },
          ].map(({ name, label, all, values }) => (
            <div className="training-field" key={name}>
              <label htmlFor={`training-filter-${name}`}>{t(label)}</label>
              {name === "year" ? <YearPicker id="training-filter-year" value={filters.year} onChange={value => setFilters(current => ({ ...current, year: value, page: 1 }))} allLabel={t(all)} ariaLabel={t(label)} /> : <div className="training-select-control"><select
                id={`training-filter-${name}`}
                name={name}
                value={filters[name]}
                onChange={filter}
              >
                <option value="">{t(all)}</option>
                {values.map((value) => (
                  <option key={value} value={value}>
                    {t(value)}
                  </option>
                ))}
              </select><ChevronDown size={16} aria-hidden="true" /></div>}
            </div>
          ))}
        </div>
        {loading ? (
          <div className="training-empty" role="status">
            <LoaderCircle className="training-spinner" size={28} />
            <p>{t("Memuat kegiatan...")}</p>
          </div>
        ) : loadError ? (
          <div className="training-empty training-load-error" role="alert">
            <p>{t("Kegiatan tidak dapat dimuat.")}</p>
            <button
              type="button"
              className="training-button"
              onClick={() => setReload((value) => value + 1)}
            >
              {t("Coba lagi")}
            </button>
          </div>
        ) : !data?.items.length ? (
          <div className="training-empty">
            <span className="training-empty-icon">
              <BookOpen size={30} strokeWidth={1.5} />
            </span>
            <h3>
              {t(filtered ? "Kegiatan tidak ditemukan" : "Belum ada kegiatan")}
            </h3>
            <p>
              {t(
                filtered
                  ? "Coba kata pencarian atau filter lain."
                  : "Tambahkan pelatihan atau seminar pertama Anda.",
              )}
            </p>
            {filtered && (
              <button type="button" className="training-button" onClick={reset}>
                {t("Reset filter")}
              </button>
            )}
          </div>
        ) : (
          <div className="training-bento">
            {data.items.map((item, index) => (
              <TrainingCard
                key={item.id}
                item={item}
                index={index}
                language={language}
                t={t}
                opening={opening !== null}
                onOpen={open}
              />
            ))}
          </div>
        )}
        {opening !== null && (
          <p className="training-opening" role="status">
            {t("Memuat kegiatan...")}
          </p>
        )}
        {!loading && !loadError && data?.total > 0 && (
          <footer className="training-pagination">
            <p>
              {t("Halaman")} {data.page} {t("dari")} {data.pages} · {data.total}{" "}
              {t("kegiatan")}
            </p>
            <div>
              <button
                type="button"
                className="training-button"
                disabled={data.page <= 1}
                onClick={() =>
                  setFilters((current) => ({ ...current, page: data.page - 1 }))
                }
              >
                <ChevronLeft size={16} />
                {t("Sebelumnya")}
              </button>
              <button
                type="button"
                className="training-button"
                disabled={data.page >= data.pages}
                onClick={() =>
                  setFilters((current) => ({ ...current, page: data.page + 1 }))
                }
              >
                {t("Berikutnya")}
                <ChevronRight size={16} />
              </button>
            </div>
          </footer>
        )}
      </section>
      {dialog && (
        <TrainingDialog
          key={`${dialog.mode}-${dialog.item?.id || "new"}`}
          title={t(title)}
          busy={busy || processing}
          onClose={close}
          t={t}
        >
          {dialog.mode === "form" && (
            <TrainingForm
              initial={dialog.item}
              onSave={save}
              onClose={close}
              onProcessing={setProcessing}
              busy={busy}
              t={t}
            />
          )}
          {dialog.mode === "detail" && (
            <TrainingDetail
              item={dialog.item}
              language={language}
              t={t}
              onClose={close}
              onEdit={() =>
                setDialog((current) => ({ ...current, mode: "form" }))
              }
            />
          )}
          {dialog.mode === "delete" && (
            <div className="training-delete">
              <h3>{dialog.item.name}</h3>
              <p>
                {t(
                  "Kegiatan dan sertifikatnya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.",
                )}
              </p>
              {dialogError && (
                <p className="training-alert" role="alert">
                  {t(dialogError)}
                </p>
              )}
              <footer className="training-dialog-actions">
                <button
                  type="button"
                  className="training-button"
                  onClick={close}
                  disabled={busy}
                >
                  {t("Batal")}
                </button>
                <button
                  type="button"
                  className="training-button training-dark"
                  onClick={remove}
                  disabled={busy}
                >
                  {t(busy ? "Menghapus..." : "Hapus kegiatan")}
                </button>
              </footer>
            </div>
          )}
        </TrainingDialog>
      )}
    </div>
  );
}
