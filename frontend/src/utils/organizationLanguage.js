import { translate } from './i18n.js';

const translations = {
  "Pengalaman Organisasi": "Organizational Experience",
  "Rekam peran, kontribusi, dan perjalanan organisasi Anda.":
    "Keep a record of your roles, contributions, and organizational journey.",
  "Total organisasi": "Total organizations",
  "Seluruh pengalaman Anda": "All your experiences",
  "Masih aktif": "Active memberships",
  "Peran yang sedang dijalani": "Your current roles",
  "Telah selesai": "Completed memberships",
  "Kontribusi yang telah dituntaskan": "Your past contributions",
  "Daftar pengalaman": "Your experiences",
  "Kelola perjalanan organisasi Anda dalam satu tempat.":
    "Manage your organizational journey in one place.",
  "Tambah Pengalaman": "Add Experience",
  "Cari pengalaman": "Search experiences",
  "Nama organisasi atau jabatan": "Organization name or position",
  "Periode keanggotaan": "Membership period",
  "Semua periode": "All periods",
  Aktif: "Active",
  Selesai: "Completed",
  "Memuat pengalaman...": "Loading experiences...",
  "Pengalaman tidak dapat dimuat.": "Unable to load experiences.",
  "Coba lagi": "Try again",
  "Belum ada pengalaman organisasi": "No organizational experiences yet",
  "Tambahkan organisasi pertama dan ceritakan kontribusi Anda.":
    "Add your first organization and describe your contributions.",
  "Pengalaman tidak ditemukan": "No experiences found",
  "Coba kata pencarian atau periode lain.":
    "Try another search term or period.",
  "Reset filter": "Reset filters",
  "Lihat detail": "View details",
  "Edit pengalaman": "Edit experience",
  "Hapus pengalaman": "Delete experience",
  Halaman: "Page",
  dari: "of",
  pengalaman: "experiences",
  Sebelumnya: "Previous",
  Berikutnya: "Next",
  "Detail Pengalaman": "Experience Details",
  "Edit Pengalaman": "Edit Experience",
  "Hapus pengalaman ini?": "Delete this experience?",
  "Nama organisasi": "Organization name",
  "Jabatan atau posisi": "Role or position",
  "Tanggal mulai": "Start date",
  "Tanggal selesai": "End date",
  "Deskripsi kegiatan": "Activity description",
  "Dokumentasi kegiatan (opsional)": "Activity documentation (optional)",
  "PDF, JPG, PNG, atau WebP. Maksimal 2 MB.":
    "PDF, JPG, PNG, or WebP. Maximum 2 MB.",
  "Masih menjadi anggota organisasi ini":
    "I am still a member of this organization",
  "Kolom bertanda * wajib diisi.": "Fields marked * are required.",
  Batal: "Cancel",
  "Simpan Pengalaman": "Save Experience",
  "Menyimpan...": "Saving...",
  "Memproses berkas...": "Processing file...",
  "Hapus berkas": "Remove file",
  Tutup: "Close",
  "Unduh dokumentasi": "Download documentation",
  "Belum ada dokumentasi": "No documentation attached",
  "Belum ada deskripsi kegiatan.": "No activity description provided.",
  "Pengalaman dan dokumentasinya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.":
    "This experience and its documentation will be permanently deleted. This action cannot be undone.",
  "Menghapus...": "Deleting...",
  "Pengalaman organisasi berhasil disimpan.":
    "Organizational experience saved.",
  "Pengalaman organisasi berhasil dihapus.":
    "Organizational experience deleted.",
  "Permintaan gagal. Silakan coba lagi.": "Request failed. Please try again.",
  "Periksa kembali kolom yang ditandai.": "Please check the marked fields.",
  "Nama organisasi minimal 3 karakter.":
    "Organization name must contain at least 3 characters.",
  "Jabatan atau posisi minimal 2 karakter.":
    "Role or position must contain at least 2 characters.",
  "Tanggal mulai harus valid dan tidak melebihi hari ini.":
    "Enter a valid start date no later than today.",
  "Tanggal selesai harus valid dan tidak sebelum tanggal mulai.":
    "Enter a valid end date on or after the start date.",
  "Deskripsi maksimal 3000 karakter.":
    "Description must not exceed 3000 characters.",
  "Format berkas tidak didukung.": "File format is not supported.",
  "Ukuran setiap berkas maksimal 2 MB.": "Maximum file size is 2 MB.",
  "Nama berkas maksimal 180 karakter.":
    "File name must not exceed 180 characters.",
  "Berkas tidak dapat dibaca.": "Unable to read file.",
};

export function organizationText(language, text) {
  return language === "en" ? translations[text] || translate(language, text) : text;
}
