import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Languages,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
  XCircle,
} from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import { api } from "../../services/api.js";
import {
  emptyOrganization,
  organizationPeriod,
} from "../../utils/studentOrganizations.js";
import { organizationText } from "../../utils/organizationLanguage.js";
import OrganizationDialog from "../../components/organizations/OrganizationDialog.jsx";
import OrganizationForm from "../../components/organizations/OrganizationForm.jsx";
import OrganizationDetail from "../../components/organizations/OrganizationDetail.jsx";
import "./organizations.css";

const initialFilters = { search: "", period: "", page: 1 };
const cardTones = ["dark", "lime", "light", "wide"];

export default function Organizations() {
  const { language, toggleLanguage } = useLanguage();
  const t = (text) => organizationText(language, text);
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
  const requestRef = useRef(0);
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setFilters((current) =>
          current.search === search ? current : { ...current, search, page: 1 },
        ),
      300,
    );
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    api(`student/organizations?${new URLSearchParams(filters)}`, null, "GET")
      .then((result) => active && setData(result))
      .catch(() => active && setLoadError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [filters, reload]);
  function close() {
    if (!busy && !processing) setDialog(null);
  }
  async function open(item, mode) {
    const request = ++requestRef.current;
    try {
      const result = await api(`student/organizations/${item.id}`, null, "GET");
      if (requestRef.current === request)
        setDialog({ mode, organization: result.organization });
    } catch {
      setNotice({
        error: true,
        message: "Permintaan gagal. Silakan coba lagi.",
      });
    }
  }
  async function save(draft) {
    setBusy(true);
    try {
      const id = dialog.organization?.id;
      await api(
        `student/organizations${id ? `/${id}` : ""}`,
        draft,
        id ? "PUT" : "POST",
      );
      setDialog(null);
      setNotice({ message: "Pengalaman organisasi berhasil disimpan." });
      setReload((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setBusy(true);
    try {
      await api(
        `student/organizations/${dialog.organization.id}`,
        {},
        "DELETE",
      );
      setDialog(null);
      setNotice({ message: "Pengalaman organisasi berhasil dihapus." });
      setReload((value) => value + 1);
    } catch {
      setNotice({
        error: true,
        message: "Permintaan gagal. Silakan coba lagi.",
      });
    } finally {
      setBusy(false);
    }
  }
  const filtered = !!(filters.search || filters.period);
  const title =
    dialog?.mode === "delete"
      ? "Hapus pengalaman ini?"
      : dialog?.mode === "detail"
        ? "Detail Pengalaman"
        : dialog?.organization?.id
          ? "Edit Pengalaman"
          : "Tambah Pengalaman";
  const cards = data?.items || [];
  return (
    <div className="student-organizations" lang={language}>
      <header className="organization-header" data-enter>
        <div>
          <p className="organization-eyebrow">
            {language === "en" ? "Student record" : "Rekam jejak mahasiswa"}
          </p>
          <h1>{t("Pengalaman Organisasi")}</h1>
          <p>{t("Rekam peran, kontribusi, dan perjalanan organisasi Anda.")}</p>
        </div>
        <button
          type="button"
          className="organization-button organization-language"
          onClick={toggleLanguage}
          aria-label={
            language === "id"
              ? "Ubah bahasa ke Inggris"
              : "Change language to Indonesian"
          }
        >
          <Languages size={18} />
          <span className={language === "id" ? "is-active" : ""}>ID</span>
          <span aria-hidden="true">/</span>
          <span className={language === "en" ? "is-active" : ""}>EN</span>
        </button>
      </header>
      <section
        className="organization-summary"
        aria-label={t("Ringkasan pengalaman")}
      >
        <SummaryCard
          tone="dark"
          icon={UsersRound}
          value={data?.summary?.total}
          label="Total organisasi"
          note="Seluruh pengalaman Anda"
          t={t}
        />
        <SummaryCard
          tone="lime"
          icon={CalendarDays}
          value={data?.summary?.active}
          label="Masih aktif"
          note="Peran yang sedang dijalani"
          t={t}
        />
        <SummaryCard
          tone="light"
          icon={FileText}
          value={data?.summary?.completed}
          label="Telah selesai"
          note="Kontribusi yang telah dituntaskan"
          t={t}
        />
      </section>
      {notice && (
        <p
          className="organization-notice"
          role={notice.error ? "alert" : "status"}
        >
          {t(notice.message)}
        </p>
      )}
      <section
        className="organization-list"
        aria-labelledby="organization-list-title"
        aria-busy={loading}
      >
        <div className="organization-list-heading">
          <div>
            <h2 id="organization-list-title">{t("Daftar pengalaman")}</h2>
            <p>
              {t("Kelola perjalanan organisasi Anda dalam satu tempat.")}{" "}
              <strong>
                {data?.total ?? 0} {t("pengalaman")}
              </strong>
            </p>
          </div>
          <button
            type="button"
            className="organization-button organization-primary"
            onClick={() =>
              setDialog({ mode: "form", organization: emptyOrganization })
            }
          >
            <Plus size={18} />
            {t("Tambah Pengalaman")}
          </button>
        </div>
        <div className="organization-filters">
          <div className="organization-search">
            <label htmlFor="organization-search">{t("Cari pengalaman")}</label>
            <div>
              <Search size={18} aria-hidden="true" />
              <input
                id="organization-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("Nama organisasi atau jabatan")}
              />
            </div>
          </div>
          <div className="organization-field">
            <label htmlFor="organization-period">
              {t("Periode keanggotaan")}
            </label>
            <div className="organization-select-control"><select
              id="organization-period"
              value={filters.period}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  period: event.target.value,
                  page: 1,
                }))
              }
            >
              <option value="">{t("Semua periode")}</option>
              <option value="active">{t("Aktif")}</option>
              <option value="completed">{t("Selesai")}</option>
            </select><ChevronDown size={16} aria-hidden="true" /></div>
          </div>
        </div>
        {loading ? (
          <Empty
            icon={LoaderCircle}
            message="Memuat pengalaman..."
            loading
            t={t}
          />
        ) : loadError ? (
          <Empty icon={XCircle} message="Pengalaman tidak dapat dimuat." t={t}>
            <button
              type="button"
              className="organization-button"
              onClick={() => setReload((value) => value + 1)}
            >
              {t("Coba lagi")}
            </button>
          </Empty>
        ) : !cards.length ? (
          <Empty
            icon={UsersRound}
            title={t(
              filtered
                ? "Pengalaman tidak ditemukan"
                : "Belum ada pengalaman organisasi",
            )}
            message={
              filtered
                ? "Coba kata pencarian atau periode lain."
                : "Tambahkan organisasi pertama dan ceritakan kontribusi Anda."
            }
            t={t}
          >
            {filtered && (
              <button
                type="button"
                className="organization-button"
                onClick={() => {
                  setSearch("");
                  setFilters(initialFilters);
                }}
              >
                {t("Reset filter")}
              </button>
            )}
          </Empty>
        ) : (
          <div className="organization-bento">
            {cards.map((item, index) => (
              <article
                className={`organization-card organization-card-${cardTones[index % cardTones.length]}`}
                key={item.id}
              >
                <div className="organization-card-top">
                  <span className="organization-card-index">0{index + 1}</span>
                  <span className="organization-status">
                    {item.isActive === false || item.endDate ? t("Selesai") : t("Aktif")}
                  </span>
                </div>
                <h3>{item.organizationName}</h3>
                <p className="organization-position">{item.position}</p>
                <p className="organization-period">
                  {organizationPeriod(item, language)}
                </p>
                <p className="organization-card-description">
                  {item.description || t("Belum ada deskripsi kegiatan.")}
                </p>
                <div className="organization-card-footer">
                  <span>
                    {item.hasDocumentation ? (
                      <FileText
                        size={16}
                        aria-label={t("Dokumentasi kegiatan (opsional)")}
                      />
                    ) : null}
                  </span>
                  <div className="organization-row-actions">
                    {[
                      [Eye, "detail", "Lihat detail"],
                      [Pencil, "form", "Edit pengalaman"],
                      [Trash2, "delete", "Hapus pengalaman"],
                    ].map(([Icon, mode, label]) => (
                      <button
                        type="button"
                        className={
                          mode === "delete" ? "organization-danger-icon" : ""
                        }
                        aria-label={`${t(label)}: ${item.organizationName}`}
                        title={t(label)}
                        key={mode}
                        onClick={() => open(item, mode)}
                      >
                        <Icon size={17} />
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {!loading && !loadError && data?.total > 0 && (
          <footer className="organization-pagination">
            <p>
              {t("Halaman")} {data.page} {t("dari")} {data.pages} · {data.total}{" "}
              {t("pengalaman")}
            </p>
            <div>
              <button
                type="button"
                className="organization-button"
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
                className="organization-button"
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
        <OrganizationDialog
          title={t(title)}
          onClose={close}
          busy={busy || processing}
          t={t}
        >
          {dialog.mode === "form" && (
            <OrganizationForm
              initial={dialog.organization}
              onSave={save}
              onCancel={close}
              onProcessing={setProcessing}
              busy={busy}
              t={t}
            />
          )}
          {dialog.mode === "detail" && (
            <OrganizationDetail
              item={dialog.organization}
              language={language}
              t={t}
              onClose={close}
              onEdit={() =>
                setDialog((current) => ({ ...current, mode: "form" }))
              }
            />
          )}
          {dialog.mode === "delete" && (
            <div className="organization-delete">
              <h3>{dialog.organization.organizationName}</h3>
              <p>
                {t(
                  "Pengalaman dan dokumentasinya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.",
                )}
              </p>
              <footer className="organization-dialog-actions">
                <button
                  type="button"
                  className="organization-button"
                  onClick={close}
                >
                  {t("Batal")}
                </button>
                <button
                  type="button"
                  className="organization-button organization-danger"
                  onClick={remove}
                >
                  {t(busy ? "Menghapus..." : "Hapus pengalaman")}
                </button>
              </footer>
            </div>
          )}
        </OrganizationDialog>
      )}
    </div>
  );
}

function SummaryCard({ tone, icon: Icon, value, label, note, t }) {
  return (
    <div className={`organization-summary-card organization-summary-${tone}`}>
      <div className="organization-summary-top">
        <span>{t(label)}</span>
        <span className="organization-summary-icon">
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
      <strong>{value ?? "—"}</strong>
      <p>{t(note)}</p>
    </div>
  );
}
function Empty({ icon: Icon, title, message, loading, t, children }) {
  return (
    <div className="organization-empty" role={loading ? "status" : undefined}>
      <Icon className={loading ? "organization-spinner" : ""} size={34} />
      <h3>{title || t(message)}</h3>
      {title && <p>{t(message)}</p>}
      {children}
    </div>
  );
}
