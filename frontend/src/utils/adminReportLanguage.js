export const reportCopy = {
  id: {
    title: 'Statistik & Laporan', intro: 'Analisis pencapaian mahasiswa, bandingkan program studi, dan susun laporan prestasi sesuai periode.',
    overview: 'Ringkasan pencapaian', studentScope: 'Mahasiswa dalam cakupan program studi', verifiedShare: 'dari total prestasi', achievementsUnit: 'prestasi',
    recap: 'Ringkasan laporan', recapNote: 'Jumlah dan proporsi prestasi berdasarkan hasil filter aktif.', groupBy: 'Kelompokkan ringkasan', byProgram: 'Per program studi', byYear: 'Per tahun', share: 'Proporsi',
    summary: ['Mahasiswa terdaftar', 'Total prestasi', 'Prestasi terverifikasi', 'Kategori prestasi', 'Program studi'],
    summaryNote: 'Jumlah mahasiswa dan program studi mengikuti filter program studi. Statistik prestasi mengikuti seluruh filter.',
    filters: 'Filter laporan', program: 'Program studi', category: 'Kategori prestasi', year: 'Tahun kegiatan', startDate: 'Tanggal mulai', endDate: 'Tanggal akhir', all: 'Semua', apply: 'Terapkan filter', reset: 'Reset filter',
    categoryChart: 'Prestasi per kategori', yearChart: 'Pencapaian per tahun', programChart: 'Perbandingan program studi', ranking: 'Ranking mahasiswa', rankingNote: '10 mahasiswa dengan jumlah prestasi Verified tertinggi pada hasil filter.',
    report: 'Rekapitulasi prestasi', reportNote: 'Ekspor dan cetak mencakup seluruh hasil filter, bukan hanya halaman ini.', export: 'Export Excel', print: 'Cetak laporan',
    student: 'Nama mahasiswa', nim: 'NIM', achievement: 'Nama prestasi', status: 'Status verifikasi', verified: 'Terverifikasi', pending: 'Menunggu verifikasi', rejected: 'Ditolak', rank: 'Peringkat', count: 'Jumlah prestasi',
    empty: 'Belum ada data untuk pilihan ini.', unknown: 'Belum diisi', loading: 'Memuat statistik dan laporan...', error: 'Laporan belum dapat dimuat. Silakan coba lagi.', retry: 'Muat ulang laporan', exported: 'Berkas Excel berhasil dibuat dan unduhan telah dimulai.', exportError: 'Ekspor belum berhasil. Silakan coba lagi.', printError: 'Laporan belum dapat dicetak. Pastikan jendela cetak tidak diblokir.', busy: 'Menyiapkan laporan...', invalidDate: 'Tanggal akhir harus sama dengan atau setelah tanggal mulai.',
    showing: 'Menampilkan', of: 'dari', previous: 'Halaman sebelumnya', next: 'Halaman berikutnya', page: 'Halaman', language: 'Ganti bahasa ke Inggris', total: 'Total prestasi', generated: 'Tanggal laporan', period: 'Periode', active: 'Filter aktif', close: 'Tutup notifikasi', printReady: 'Laporan siap. Pilih Cetak atau Simpan sebagai PDF di jendela cetak.',
  },
  en: {
    title: 'Statistics & Reports', intro: 'Analyze student achievements, compare study programs, and prepare reports for a selected period.',
    overview: 'Achievement overview', studentScope: 'Students within the study program scope', verifiedShare: 'of all achievements', achievementsUnit: 'achievements',
    recap: 'Report summary', recapNote: 'Achievement counts and shares within the applied filters.', groupBy: 'Group report summary', byProgram: 'By study program', byYear: 'By year', share: 'Share',
    summary: ['Registered students', 'Total achievements', 'Verified achievements', 'Achievement categories', 'Study programs'],
    summaryNote: 'Student and program counts follow the study program filter. Achievement statistics follow all filters.',
    filters: 'Report filters', program: 'Study program', category: 'Achievement category', year: 'Activity year', startDate: 'Start date', endDate: 'End date', all: 'All', apply: 'Apply filters', reset: 'Reset filters',
    categoryChart: 'Achievements by category', yearChart: 'Achievements by year', programChart: 'Study program comparison', ranking: 'Student ranking', rankingNote: 'Top 10 students by Verified achievements within the applied filters.',
    report: 'Achievement report', reportNote: 'Export and print include all filtered results, not just this page.', export: 'Export Excel', print: 'Print report',
    student: 'Student name', nim: 'Student ID', achievement: 'Achievement name', status: 'Verification status', verified: 'Verified', pending: 'Awaiting verification', rejected: 'Rejected', rank: 'Rank', count: 'Achievement count',
    empty: 'No data for the selected filters.', unknown: 'Not provided', loading: 'Loading statistics and reports...', error: 'The report could not be loaded. Please try again.', retry: 'Reload report', exported: 'The Excel file was created and the download has started.', exportError: 'Export failed. Please try again.', printError: 'The report could not be printed. Make sure pop-up windows are allowed.', busy: 'Preparing report...', invalidDate: 'End date must be on or after the start date.',
    showing: 'Showing', of: 'of', previous: 'Previous page', next: 'Next page', page: 'Page', language: 'Switch language to Indonesian', total: 'Total achievements', generated: 'Report date', period: 'Period', active: 'Applied filters', close: 'Dismiss notification', printReady: 'The report is ready. Choose Print or Save as PDF in the print dialog.',
  },
};

export const reportStatus = (value, text) => ({ Verified: text.verified, Pending: text.pending, Rejected: text.rejected }[value] || value);
const categories = { Akademik: 'Academic', 'Non-akademik': 'Non-academic', Penelitian: 'Research', Kompetisi: 'Competition', Organisasi: 'Organization', Pelatihan: 'Training', 'Pengabdian masyarakat': 'Community service', Seni: 'Arts', Olahraga: 'Sports' };
export const reportCategory = (value, language) => language === 'en' ? categories[value] || value : value;
