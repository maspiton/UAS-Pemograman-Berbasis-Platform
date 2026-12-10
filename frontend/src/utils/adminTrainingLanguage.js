export const adminTrainingCopy = {
  id: {
    title: 'Data Pelatihan & Seminar', description: 'Pantau partisipasi mahasiswa dalam pelatihan dan seminar, serta periksa sertifikat keikutsertaannya.',
    summary: ['Total kegiatan', 'Mahasiswa peserta', 'Pelatihan', 'Seminar', 'Sertifikat tersedia'],
    overview: 'Ringkasan kegiatan', list: 'Daftar kegiatan mahasiswa', listDescription: 'Temukan kegiatan dan dokumen pendukung melalui pencarian dan filter.',
    search: 'Cari mahasiswa, NIM, atau nama kegiatan', searchLabel: 'Pencarian kegiatan', type: 'Jenis kegiatan', organizer: 'Penyelenggara', year: 'Tahun pelaksanaan',
    allTypes: 'Semua jenis', allOrganizers: 'Semua penyelenggara', allYears: 'Semua tahun', student: 'Nama mahasiswa', nim: 'NIM', activity: 'Nama kegiatan', date: 'Tanggal pelaksanaan', certificate: 'Sertifikat keikutsertaan', action: 'Aksi',
    available: 'Tersedia', unavailable: 'Belum tersedia', details: 'Lihat detail', viewCertificate: 'Lihat sertifikat',
    loading: 'Memuat data kegiatan...', error: 'Data kegiatan belum dapat dimuat. Silakan coba lagi.', retry: 'Coba lagi', empty: 'Tidak ada kegiatan ditemukan', emptyHint: 'Coba kata kunci lain atau reset filter pencarian.', reset: 'Reset filter',
    showing: 'Menampilkan', of: 'dari', records: 'kegiatan', previous: 'Halaman sebelumnya', next: 'Halaman berikutnya', page: 'Halaman',
    detail: 'Detail kegiatan', identity: 'Identitas mahasiswa', information: 'Informasi kegiatan', descriptionLabel: 'Deskripsi kegiatan', documents: 'Dokumen pendukung',
    opened: 'Detail kegiatan dibuka. Periksa informasi dan sertifikat keikutsertaan di bawah.', missing: 'Mahasiswa belum mengunggah sertifikat keikutsertaan.', documentError: 'Sertifikat tidak dapat dimuat. Coba buka dokumen atau muat ulang detail kegiatan.', pdfFallback: 'Pratinjau PDF tidak didukung di peramban ini. Gunakan tombol Buka sertifikat.',
    open: 'Buka sertifikat', download: 'Unduh sertifikat', close: 'Tutup detail', dismiss: 'Tutup notifikasi', language: 'Ganti bahasa ke Inggris',
  },
  en: {
    title: 'Training & Seminar Data', description: 'Monitor student participation in training and seminars, and review their participation certificates.',
    summary: ['Total activities', 'Participating students', 'Training sessions', 'Seminars', 'Available certificates'],
    overview: 'Activity overview', list: 'Student activity list', listDescription: 'Find activities and supporting documents using search and filters.',
    search: 'Search student, student ID, or activity', searchLabel: 'Activity search', type: 'Activity type', organizer: 'Organizer', year: 'Activity year',
    allTypes: 'All types', allOrganizers: 'All organizers', allYears: 'All years', student: 'Student name', nim: 'Student ID', activity: 'Activity name', date: 'Activity date', certificate: 'Participation certificate', action: 'Actions',
    available: 'Available', unavailable: 'Not available', details: 'View details', viewCertificate: 'View certificate',
    loading: 'Loading activity data...', error: 'Activity data could not be loaded. Please try again.', retry: 'Try again', empty: 'No activities found', emptyHint: 'Try another search term or reset the filters.', reset: 'Reset filters',
    showing: 'Showing', of: 'of', records: 'activities', previous: 'Previous page', next: 'Next page', page: 'Page',
    detail: 'Activity details', identity: 'Student identity', information: 'Activity information', descriptionLabel: 'Activity description', documents: 'Supporting documents',
    opened: 'Activity details opened. Review the information and participation certificate below.', missing: 'The student has not uploaded a participation certificate.', documentError: 'The certificate could not be loaded. Try opening the document or reloading the activity details.', pdfFallback: 'This browser does not support PDF previews. Use Open certificate instead.',
    open: 'Open certificate', download: 'Download certificate', close: 'Close details', dismiss: 'Dismiss notification', language: 'Switch language to Indonesian',
  },
};

export const adminTrainingType = (value, language) => language === 'en' && value === 'Pelatihan' ? 'Training' : value;
