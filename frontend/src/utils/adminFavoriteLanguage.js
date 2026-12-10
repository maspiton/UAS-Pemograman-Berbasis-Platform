export const adminFavoriteCopy = {
  id: {
    publicPortfolios: 'Portofolio publik', publicNote: 'Jelajahi portofolio publik mahasiswa dan klik love untuk menyimpannya.', publicEmpty: 'Belum ada portofolio publik', publicEmptyNote: 'Portofolio mahasiswa akan muncul setelah dibagikan secara publik.', save: 'Simpan Favorit', savedNotice: 'Portofolio berhasil disimpan ke favorit.', saveError: 'Portofolio belum dapat disimpan.',
    title: 'Portofolio Favorit', intro: 'Akses kembali portofolio mahasiswa pilihan dan tinjau pencapaian terverifikasi dalam satu koleksi.',
    language: 'Ganti bahasa ke Inggris', saved: 'Portofolio tersimpan', collection: 'Koleksi favorit admin', summaryNote: 'Portofolio yang disimpan oleh akun Anda. Jumlah total tidak berubah saat pencarian atau filter diterapkan.',
    library: 'Koleksi portofolio', libraryNote: 'Tinjau ringkasan prestasi atau buka portofolio lengkap mahasiswa.',
    search: 'Cari nama atau NIM', searchPlaceholder: 'Masukkan nama atau NIM mahasiswa', program: 'Program studi', allPrograms: 'Semua program studi', reset: 'Reset pencarian', results: 'portofolio ditampilkan',
    pause: 'Jeda otomatis', play: 'Aktifkan otomatis', previous: 'Geser ke kiri', next: 'Geser ke kanan', reduced: 'Gerakan otomatis nonaktif mengikuti preferensi perangkat.', motionNote: 'Arahkan kursor atau fokus ke koleksi untuk menjeda. Geser untuk melihat portofolio lainnya.',
    verified: 'Prestasi terverifikasi', highlights: 'Pencapaian utama', noHighlights: 'Belum ada prestasi terverifikasi.', unknown: 'Program studi belum diisi', nim: 'NIM', view: 'Lihat Portofolio', remove: 'Hapus Favorit',
    emptyTitle: 'Belum ada portofolio favorit', emptyNote: 'Portofolio mahasiswa yang telah Anda simpan sebagai favorit akan muncul di sini.', noResults: 'Portofolio tidak ditemukan', noResultsNote: 'Coba nama, NIM, atau program studi lain.',
    loading: 'Memuat portofolio favorit…', error: 'Daftar favorit belum dapat dimuat. Silakan coba lagi.', retry: 'Muat ulang koleksi',
    confirmTitle: 'Hapus portofolio dari favorit?', confirmNote: 'Hanya portofolio ini yang dikeluarkan dari koleksi Anda. Data mahasiswa dan prestasinya tidak dihapus.', cancel: 'Batal', removing: 'Menghapus…', removed: 'Portofolio berhasil dihapus dari favorit.', removeError: 'Portofolio belum dapat dihapus. Silakan coba lagi.', dismiss: 'Tutup notifikasi',
  },
  en: {
    publicPortfolios: 'Public portfolios', publicNote: 'Explore public student portfolios and click the heart to save them.', publicEmpty: 'No public portfolios yet', publicEmptyNote: 'Student portfolios will appear once they are shared publicly.', save: 'Save Favorite', savedNotice: 'Portfolio saved to favorites.', saveError: 'The portfolio could not be saved.',
    title: 'Favorite Portfolios', intro: 'Revisit selected student portfolios and review verified achievements in one collection.',
    language: 'Switch language to Indonesian', saved: 'Saved portfolios', collection: 'Admin favorite collection', summaryNote: 'Portfolios saved by your account. The total does not change when searching or filtering.',
    library: 'Portfolio collection', libraryNote: 'Review achievement summaries or open a student’s complete portfolio.',
    search: 'Search name or student ID', searchPlaceholder: 'Enter a student name or ID', program: 'Study program', allPrograms: 'All study programs', reset: 'Reset search', results: 'portfolios displayed',
    pause: 'Pause autoplay', play: 'Enable autoplay', previous: 'Scroll left', next: 'Scroll right', reduced: 'Automatic motion is disabled by your device preference.', motionNote: 'Hover or focus within the collection to pause. Swipe to see other portfolios.',
    verified: 'Verified achievements', highlights: 'Achievement highlights', noHighlights: 'No verified achievements yet.', unknown: 'Study program not provided', nim: 'Student ID', view: 'View Portfolio', remove: 'Remove Favorite',
    emptyTitle: 'No favorite portfolios yet', emptyNote: 'Student portfolios you have saved as favorites will appear here.', noResults: 'No portfolios found', noResultsNote: 'Try another name, student ID, or study program.',
    loading: 'Loading favorite portfolios…', error: 'Favorites could not be loaded. Please try again.', retry: 'Reload collection',
    confirmTitle: 'Remove portfolio from favorites?', confirmNote: 'Only this portfolio is removed from your collection. Student records and achievements are not deleted.', cancel: 'Cancel', removing: 'Removing…', removed: 'The portfolio was removed from favorites.', removeError: 'The portfolio could not be removed. Please try again.', dismiss: 'Dismiss notification',
  },
};

export function favoriteInitials(name = '') {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'M';
}

export function portfolioUrl(nim) {
  return `/portfolio/${encodeURIComponent(nim)}`;
}

export function formatFavoriteAward(award) {
  const value = String(award ?? '').trim();
  const rank = /^(?:satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|\d+)$/i;
  return rank.test(value) ? `Juara ${value.toLowerCase()}` : value;
}
