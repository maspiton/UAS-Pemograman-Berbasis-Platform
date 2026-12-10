const copy = {
  id: {
    title: 'Notifikasi', intro: 'Pantau hasil verifikasi prestasi dan pembaruan status pengajuan Anda.',
    total: 'Total notifikasi', unread: 'Belum dibaca', read: 'Sudah dibaca', summary: 'Ringkasan notifikasi',
    totalNote: 'Seluruh pembaruan aktivitas akun', unreadNote: 'Pembaruan yang belum Anda periksa', readNote: 'Informasi yang sudah Anda periksa',
    list: 'Pusat notifikasi', listNote: 'Pembaruan terbaru ditampilkan lebih dahulu.', mark: 'Tandai Semua Dibaca',
    search: 'Cari notifikasi', placeholder: 'Cari judul atau isi notifikasi', category: 'Kategori', categories: 'Semua kategori',
    verified: 'Prestasi Terverifikasi', rejected: 'Prestasi Ditolak', status: 'Perubahan Status Pengajuan',
    verifiedTitle: 'Prestasi berhasil diverifikasi', rejectedTitle: 'Pengajuan prestasi ditolak', statusTitle: 'Status pengajuan diperbarui',
    readFilter: 'Status baca', all: 'Semua', detail: 'Lihat detail', achievement: 'Nama prestasi atau kegiatan',
    update: 'Perubahan status pengajuan', reason: 'Alasan penolakan dari admin', received: 'Waktu pembaruan status', close: 'Tutup',
    empty: 'Tidak ada hasil yang cocok', emptyNote: 'Coba kata pencarian atau filter lain.', noNotifications: 'Belum ada notifikasi',
    noNotificationsNote: 'Hasil verifikasi dan perubahan status pengajuan akan muncul di sini.',
    previous: 'Sebelumnya', next: 'Berikutnya', page: 'Halaman', of: 'dari', notificationCount: 'notifikasi',
    marked: 'Semua notifikasi berhasil ditandai sebagai sudah dibaca.', markedOne: 'Notifikasi ditandai sebagai sudah dibaca.',
    loading: 'Memuat notifikasi...', loadError: 'Notifikasi belum dapat dimuat', retryNote: 'Periksa koneksi Anda lalu coba lagi.',
    retry: 'Coba lagi', reset: 'Reset filter', actionError: 'Notifikasi belum berhasil ditandai dibaca. Silakan coba lagi.',
    switchLanguage: 'Ubah bahasa ke Inggris', Pending: 'Menunggu verifikasi', Verified: 'Terverifikasi', Rejected: 'Ditolak',
  },
  en: {
    title: 'Notifications', intro: 'Keep track of achievement reviews and updates to your submissions.',
    total: 'Total notifications', unread: 'Unread', read: 'Read', summary: 'Notification summary',
    totalNote: 'All account activity updates', unreadNote: 'Updates waiting for your review', readNote: 'Information you have already reviewed',
    list: 'Notification center', listNote: 'Your latest updates appear first.', mark: 'Mark All as Read',
    search: 'Search notifications', placeholder: 'Search titles or notification content', category: 'Category', categories: 'All categories',
    verified: 'Verified Achievement', rejected: 'Rejected Achievement', status: 'Submission Status Change',
    verifiedTitle: 'Achievement verified', rejectedTitle: 'Achievement submission rejected', statusTitle: 'Submission status updated',
    readFilter: 'Read status', all: 'All', detail: 'View details', achievement: 'Achievement or activity name',
    update: 'Submission status change', reason: 'Rejection reason from admin', received: 'Status update time', close: 'Close',
    empty: 'No matching notifications', emptyNote: 'Try another search term or filter.', noNotifications: 'No notifications yet',
    noNotificationsNote: 'Review decisions and submission status changes will appear here.',
    previous: 'Previous', next: 'Next', page: 'Page', of: 'of', notificationCount: 'notifications',
    marked: 'All notifications have been marked as read.', markedOne: 'Notification marked as read.',
    loading: 'Loading notifications...', loadError: 'Unable to load notifications', retryNote: 'Check your connection and try again.',
    retry: 'Try again', reset: 'Reset filters', actionError: 'Unable to mark notifications as read. Please try again.',
    switchLanguage: 'Change language to Indonesian', Pending: 'Awaiting review', Verified: 'Verified', Rejected: 'Rejected',
  },
};

export function notificationText(language, key) {
  return (copy[language] || copy.id)[key] || key;
}

export function notificationStatus(language, status) {
  return notificationText(language, status);
}

// User-authored achievement names and admin reasons remain in their original language.
export function notificationMessage(language, item) {
  const name = `“${item.achievementName}”`;
  if (language === 'en') {
    if (item.category === 'verified') return `Your submission for ${name} has been approved by the admin.`;
    if (item.category === 'rejected') return `Your submission for ${name} has been rejected by the admin. Review the reason before making changes.`;
    return `The status of ${name} has changed to ${notificationStatus(language, item.status)}.`;
  }
  if (item.category === 'verified') return `Pengajuan ${name} telah disetujui dan diverifikasi oleh admin.`;
  if (item.category === 'rejected') return `Pengajuan ${name} ditolak oleh admin. Periksa alasan penolakan untuk mengetahui bagian yang perlu diperbaiki.`;
  return `Status pengajuan ${name} berubah menjadi ${notificationStatus(language, item.status)}.`;
}
