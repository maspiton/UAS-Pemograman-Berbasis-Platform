import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown, BadgeCheck, BookOpen, ChevronDown, ChevronLeft, ChevronRight, Eye,
  FileText, Filter, Languages, LoaderCircle, Mail, Search, UsersRound, X,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { adminText } from '../../utils/adminNavigation.js';
import { api } from '../../services/api.js';
import './admin-students.css';

const PAGE_SIZE = 8;
const emptyStudents = [];

const summaryCards = [
  { key: 'students', label: 'Total mahasiswa', en: 'Total students', icon: UsersRound, tone: 'dark' },
  { key: 'programs', label: 'Program studi', en: 'Study programs', icon: BookOpen, tone: 'lime' },
  { key: 'faculties', label: 'Fakultas', en: 'Faculties', icon: Filter, tone: 'white' },
  { key: 'achievements', label: 'Total prestasi mahasiswa', en: 'Total student achievements', icon: BadgeCheck, tone: 'dark' },
];

function getInitials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'M';
}

function StudentAvatar({ student }) {
  return student.photoUrl
    ? <img className="admin-student-avatar" src={student.photoUrl} alt={`Foto profil ${student.name}`} />
    : <span className="admin-student-avatar admin-student-avatar-fallback" aria-hidden="true">{getInitials(student.name)}</span>;
}

function SummaryCard({ card, value, language }) {
  const Icon = card.icon;
  return <article className={`admin-student-summary ${card.tone}`}><span className="admin-student-summary-icon"><Icon size={19} aria-hidden="true" /></span><div><p>{adminText(language, card.label, card.en)}</p><strong>{value === null ? '—' : value.toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}</strong></div></article>;
}

function DetailDialog({ student, language, onClose, onPortfolio }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = previousOverflow; };
  }, []);
  const text = (id, en) => adminText(language, id, en);
  const achievements = { total: 0, verified: 0, pending: 0, rejected: 0, ...student.achievements };
  return <dialog ref={dialogRef} className="admin-student-dialog fixed inset-0 z-50 items-center justify-center p-4" aria-labelledby="student-detail-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="admin-student-dialog-card">
      <button type="button" className="admin-student-dialog-close" onClick={onClose} aria-label={text('Tutup detail mahasiswa', 'Close student details')}><X size={19} aria-hidden="true" /></button>
      <div className="admin-student-detail-heading"><StudentAvatar student={student} /><div><p>{text('Detail mahasiswa', 'Student details')}</p><h2 id="student-detail-title">{student.name}</h2><span>{student.nim}</span></div></div>
      {student.detailLoading ? <div className="admin-student-detail-loading" role="status" aria-live="polite"><LoaderCircle className="admin-students-spinner" size={30} aria-hidden="true" /><span>{text('Memuat detail mahasiswa...', 'Loading student details...')}</span></div> : <dl className="admin-student-detail-grid"><div><dt>{text('Program studi', 'Study program')}</dt><dd>{student.program || '—'}</dd></div><div><dt>{text('Fakultas', 'Faculty')}</dt><dd>{student.faculty || '—'}</dd></div><div><dt>Email</dt><dd>{student.email || '—'}</dd></div><div><dt>{text('Telepon', 'Phone')}</dt><dd>{student.phone || '—'}</dd></div><div><dt>{text('Total prestasi', 'Total achievements')}</dt><dd>{achievements.total}</dd></div><div><dt>{text('Terverifikasi', 'Verified')}</dt><dd>{achievements.verified}</dd></div><div><dt>{text('Menunggu verifikasi', 'Awaiting verification')}</dt><dd>{achievements.pending}</dd></div><div><dt>{text('Ditolak', 'Rejected')}</dt><dd>{achievements.rejected}</dd></div></dl>}
      <div className="admin-student-dialog-actions"><button type="button" className="admin-student-secondary-button" onClick={onClose}>{text('Tutup', 'Close')}</button><button type="button" className="admin-student-primary-button" onClick={() => onPortfolio(student)}><FileText size={17} aria-hidden="true" />{text('Lihat portofolio', 'View portfolio')}</button></div>
    </div>
  </dialog>;
}

export default function AdminStudents({ students: suppliedStudents = null, onOpenPortfolio }) {
  const { language, toggleLanguage } = useLanguage();
  const text = (id, en) => adminText(language, id, en);
  const [query, setQuery] = useState('');
  const [program, setProgram] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [notice, setNotice] = useState('');
  const [remoteStudents, setRemoteStudents] = useState(null);
  const [loading, setLoading] = useState(suppliedStudents === null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (suppliedStudents !== null) return undefined;
    let active = true;
    setLoading(true);
    setError(false);
    setRemoteStudents(null);
    api('admin/students', null, 'GET')
            .then(result => { if (active) { setRemoteStudents(result.students ?? result.items ?? []); setPage(1); } })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [suppliedStudents, refresh]);

  const students = suppliedStudents ?? remoteStudents ?? emptyStudents;
  const available = suppliedStudents !== null || remoteStudents !== null;

  const programs = useMemo(() => [...new Set(students.map(student => student.program).filter(Boolean))].sort(), [students]);
  const summary = useMemo(() => ({
    students: students.length,
    programs: new Set(students.map(student => student.program).filter(Boolean)).size,
    faculties: new Set(students.map(student => student.faculty).filter(Boolean)).size,
    achievements: students.reduce((total, student) => total + (student.achievements?.total || 0), 0),
  }), [students]);
  const filteredStudents = useMemo(() => students.filter(student => {
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery = !normalizedQuery || student.name.toLowerCase().includes(normalizedQuery) || student.nim.toLowerCase().includes(normalizedQuery);
    return matchesQuery && (program === 'all' || student.program === program);
  }).sort((first, second) => sort === 'achievements' ? (second.achievements?.total || 0) - (first.achievements?.total || 0) : first.name.localeCompare(second.name)), [students, query, program, sort]);
  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const visibleStudents = filteredStudents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const changeFilter = setter => value => { setter(value); setPage(1); };
  const emptyTitle = loading
    ? text('Memuat data mahasiswa...', 'Loading student data...')
    : error ? text('Data mahasiswa belum dapat dimuat', 'Student data unavailable')
      : query || program !== 'all' ? text('Tidak ada hasil pencarian', 'No matching students')
        : text('Belum ada data mahasiswa', 'No student data yet');
  const emptyDescription = loading
    ? text('Sedang mengambil data mahasiswa terdaftar.', 'Fetching registered students.')
    : error ? text('Periksa koneksi lalu tekan Coba lagi.', 'Check your connection and select Try again.')
      : query || program !== 'all' ? text('Tidak ada mahasiswa yang sesuai dengan pencarian atau filter.', 'No students match the current search or filter.')
        : text('Belum ada akun mahasiswa yang terdaftar.', 'No student accounts have been registered.');

  async function openStudent(student) {
    setSelectedStudent({ ...student, detailLoading: true });
    try {
      const result = await api(`admin/students/${encodeURIComponent(student.id)}`, null, 'GET');
      const profile = result.profile ?? {};
      setSelectedStudent({ ...student, ...profile, detailLoading: false, program: profile.studyProgram ?? student.program ?? student.studyProgram ?? '', achievements: result.achievementSummary ?? student.achievements ?? { total: 0, verified: 0, pending: 0, rejected: 0 }, organizations: result.organizations ?? [], trainings: result.trainings ?? [] });
    } catch {
      setSelectedStudent(null);
      setNotice(text('Detail mahasiswa belum dapat dimuat.', 'Student details could not be loaded.'));
    }
  }

  function openPortfolio(student) {
    if (onOpenPortfolio) onOpenPortfolio(student);
    else if (/^\d{5,25}$/.test(student.nim)) window.open(`/portfolio/${student.nim}`, '_blank', 'noopener,noreferrer');
    else setNotice(text('NIM belum tersedia untuk membuka portofolio.', 'A student ID is required to open the portfolio.'));
  }

  return <div className="admin-students-page">
    <header className="admin-students-header"><div><p className="admin-students-eyebrow">{text('Manajemen data', 'Data management')}</p><h1>{text('Data Mahasiswa', 'Student Data')}</h1><p>{text('Kelola informasi mahasiswa terdaftar dan pantau ringkasan prestasi mereka.', 'Manage registered student information and monitor their achievement summaries.')}</p></div><button type="button" className="admin-students-language" onClick={toggleLanguage} aria-label={text('Ganti bahasa ke Inggris', 'Switch language to Indonesian')}><Languages size={18} aria-hidden="true" /><span className={language === 'id' ? 'is-active' : ''}>ID</span><span aria-hidden="true">/</span><span className={language === 'en' ? 'is-active' : ''}>EN</span></button></header>
    {notice && <div className="admin-students-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice('')} aria-label={text('Tutup pemberitahuan', 'Close notification')}><X size={17} aria-hidden="true" /></button></div>}
    {error && <div className="admin-students-notice" role="alert"><span>{text('Data mahasiswa gagal dimuat. Silakan coba lagi.', 'Student data could not be loaded. Please try again.')}</span><button type="button" onClick={() => setRefresh(value => value + 1)}>{text('Coba lagi', 'Try again')}</button></div>}
    <section className="admin-students-summary" aria-label={text('Ringkasan mahasiswa', 'Student summary')}>{summaryCards.map(card => <SummaryCard key={card.key} card={card} value={available ? summary[card.key] : null} language={language} />)}</section>
    <section className="admin-students-panel" aria-labelledby="student-list-title"><div className="admin-students-panel-heading"><div><h2 id="student-list-title">{text('Daftar mahasiswa', 'Student list')}</h2><p>{text('Cari dan tinjau informasi akademik mahasiswa.', 'Search and review student academic information.')}</p></div><UsersRound size={21} aria-hidden="true" /></div>
      <div className="admin-students-toolbar"><label className="admin-students-search"><Search size={18} aria-hidden="true" /><span className="sr-only">{text('Cari mahasiswa', 'Search students')}</span><input value={query} onChange={event => changeFilter(setQuery)(event.target.value)} placeholder={text('Cari nama atau NIM', 'Search name or student ID')} /></label><label className="admin-students-select"><span className="sr-only">{text('Filter program studi', 'Filter study program')}</span><div className="admin-students-filter-control"><select value={program} onChange={event => changeFilter(setProgram)(event.target.value)}><option value="all">{text('Semua program studi', 'All study programs')}</option>{programs.map(item => <option key={item} value={item}>{item}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div></label><label className="admin-students-select"><span className="sr-only">{text('Urutkan data', 'Sort data')}</span><div className="admin-students-filter-control"><select value={sort} onChange={event => setSort(event.target.value)}><option value="name">{text('Urutkan nama', 'Sort by name')}</option><option value="achievements">{text('Urutkan prestasi', 'Sort by achievements')}</option></select><ArrowUpDown size={16} aria-hidden="true" /></div></label></div>
      <div className="admin-students-table-wrap" aria-busy={loading}>{loading ? <div className="admin-students-loading" role="status" aria-live="polite"><LoaderCircle className="admin-students-spinner" size={30} aria-hidden="true" /><span>{text('Memuat data mahasiswa...', 'Loading student data...')}</span></div> : <><table className="admin-students-table"><caption className="sr-only">{text('Daftar mahasiswa terdaftar', 'Registered student list')}</caption><thead><tr><th>{text('Mahasiswa', 'Student')}</th><th>{text('Program studi', 'Study program')}</th><th>{text('Fakultas', 'Faculty')}</th><th>{text('Email', 'Email')}</th><th>{text('Prestasi', 'Achievements')}</th><th><span className="sr-only">{text('Aksi', 'Actions')}</span></th></tr></thead><tbody>{visibleStudents.map(student => <tr key={student.id}><td><div className="admin-student-name"><StudentAvatar student={student} /><div><strong>{student.name}</strong><span>{student.nim || '—'}</span></div></div></td><td>{student.program || '—'}</td><td>{student.faculty || '—'}</td><td><a href={`mailto:${student.email}`} className="admin-student-email"><Mail size={15} aria-hidden="true" />{student.email}</a></td><td><strong>{student.achievements?.total || 0}</strong></td><td><button type="button" className="admin-student-detail-button admin-student-view-button" onClick={() => openStudent(student)}><Eye size={16} aria-hidden="true" />{text('Detail', 'Details')}</button></td></tr>)}</tbody></table>{!visibleStudents.length && <div className="admin-students-empty" role="status"><UsersRound size={28} aria-hidden="true" /><h3>{emptyTitle}</h3><p>{emptyDescription}</p></div>}</>}</div>
      <div className="admin-students-pagination"><span>{text(`Menampilkan ${visibleStudents.length} dari ${filteredStudents.length} mahasiswa`, `Showing ${visibleStudents.length} of ${filteredStudents.length} students`)}</span><div><button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)} aria-label={text('Halaman sebelumnya', 'Previous page')}><ChevronLeft size={17} aria-hidden="true" /></button><strong>{page} / {totalPages}</strong><button type="button" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)} aria-label={text('Halaman berikutnya', 'Next page')}><ChevronRight size={17} aria-hidden="true" /></button></div></div>
    </section>
    {selectedStudent && <DetailDialog student={selectedStudent} language={language} onClose={() => setSelectedStudent(null)} onPortfolio={openPortfolio} />}
  </div>;
}
