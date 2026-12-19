import { translate } from './i18n.js';

const en = {
  "Pelatihan & Seminar": "Training & Seminars",
  "Catat kegiatan belajar, simpan sertifikat, dan kelola agenda Anda.":
    "Record your learning activities, keep certificates, and manage your schedule.",
  "Total kegiatan": "Total activities",
  "Seluruh riwayat dan agenda": "Your history and schedule",
  "Telah diikuti": "Attended",
  "Kegiatan hingga hari ini": "Activities up to today",
  "Akan datang": "Upcoming",
  "Agenda belajar berikutnya": "Your next learning activities",
  "Ringkasan kegiatan": "Activity overview",
  "Daftar kegiatan": "Activity records",
  "Kelola pelatihan dan seminar Anda.": "Manage your training and seminars.",
  "Tambah Kegiatan": "Add Activity",
  "Cari kegiatan": "Search activities",
  "Nama kegiatan atau penyelenggara": "Activity name or organizer",
  "Jenis kegiatan": "Activity type",
  "Semua jenis": "All types",
  Pelatihan: "Training",
  Seminar: "Seminar",
  "Tahun pelaksanaan": "Activity year",
  "Semua tahun": "All years",
  "Sertifikat tersedia": "Certificate available",
  "Belum ada sertifikat": "No certificate yet",
  "Lihat detail": "View details",
  "Edit kegiatan": "Edit activity",
  "Hapus kegiatan": "Delete activity",
  "Memuat kegiatan...": "Loading activities...",
  "Kegiatan tidak dapat dimuat.": "Unable to load activities.",
  "Coba lagi": "Try again",
  "Belum ada kegiatan": "No activities yet",
  "Tambahkan pelatihan atau seminar pertama Anda.":
    "Add your first training course or seminar.",
  "Kegiatan tidak ditemukan": "No activities found",
  "Coba kata pencarian atau filter lain.": "Try another search term or filter.",
  "Reset filter": "Reset filters",
  Halaman: "Page",
  dari: "of",
  kegiatan: "activities",
  Sebelumnya: "Previous",
  Berikutnya: "Next",
  "Detail Kegiatan": "Activity Details",
  "Edit Kegiatan": "Edit Activity",
  "Hapus kegiatan ini?": "Delete this activity?",
  "Nama pelatihan atau seminar": "Training or seminar name",
  Penyelenggara: "Organizer",
  "Tanggal pelaksanaan": "Activity date",
  "Deskripsi kegiatan": "Activity description",
  "Sertifikat keikutsertaan": "Participation certificate",
  "PDF, JPG, atau PNG. Maksimal 2 MB.": "PDF, JPG, or PNG. Maximum 2 MB.",
  "Sertifikat dapat ditambahkan setelah kegiatan selesai.":
    "You can add the certificate after the activity.",
  "Kolom bertanda * wajib diisi.": "Fields marked * are required.",
  Batal: "Cancel",
  "Simpan Kegiatan": "Save Activity",
  "Menyimpan...": "Saving...",
  "Menghapus...": "Deleting...",
  "Memproses sertifikat...": "Processing certificate...",
  "Hapus sertifikat": "Remove certificate",
  Tutup: "Close",
  "Lihat sertifikat": "View certificate",
  "Unduh sertifikat": "Download certificate",
  "Belum ada deskripsi kegiatan.": "No activity description provided.",
  "Kegiatan dan sertifikatnya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.":
    "This activity and its certificate will be permanently deleted. This action cannot be undone.",
  "Kegiatan berhasil disimpan.": "Activity saved.",
  "Kegiatan berhasil dihapus.": "Activity deleted.",
  "Permintaan gagal. Silakan coba lagi.": "Request failed. Please try again.",
  "Periksa kembali kolom yang ditandai.": "Please check the marked fields.",
  "Nama kegiatan harus 3–180 karakter.":
    "Activity name must contain 3–180 characters.",
  "Penyelenggara harus 2–180 karakter.":
    "Organizer must contain 2–180 characters.",
  "Pilih jenis kegiatan.": "Select an activity type.",
  "Masukkan tanggal pelaksanaan yang valid.": "Enter a valid activity date.",
  "Deskripsi maksimal 3000 karakter.":
    "Description must not exceed 3000 characters.",
  "Gunakan sertifikat PDF, JPG, atau PNG.":
    "Use a PDF, JPG, or PNG certificate.",
  "Ukuran sertifikat maksimal 2 MB.": "Maximum certificate size is 2 MB.",
  "Nama berkas tidak valid.": "Invalid file name.",
  "Sertifikat tidak dapat dibaca.": "Unable to read certificate.",
  "Sertifikat harus sesuai format PDF, JPG, atau PNG dan maksimal 2 MB.":
    "Certificate must match PDF, JPG, or PNG format and not exceed 2 MB.",
  "Nama kegiatan minimal 3 karakter.":
    "Activity name must contain at least 3 characters.",
  "Nama kegiatan maksimal 180 karakter.":
    "Activity name must not exceed 180 characters.",
  "Penyelenggara minimal 2 karakter.":
    "Organizer must contain at least 2 characters.",
  "Penyelenggara maksimal 180 karakter.":
    "Organizer must not exceed 180 characters.",
  "Kegiatan tidak ditemukan.": "Activity not found.",
  "Isi berkas tidak valid.": "Invalid file contents.",
};
export const trainingText = (language, text) =>
  language === "en" ? en[text] || translate(language, text) : text;
