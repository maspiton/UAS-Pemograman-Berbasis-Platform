# Notifikasi mahasiswa

Halaman khusus menu Notifikasi mahasiswa; halaman lain tidak diubah. Menggunakan Plus Jakarta Sans dan palet pada `design.md`.

## Fitur

- Tiga kartu ringkasan, pencarian dengan debounce, filter kategori/status baca, dan pagination 6 item.
- Notifikasi terverifikasi, ditolak beserta alasan admin, dan perubahan status pengajuan.
- Detail memakai dialog native dengan Escape, focus trap bawaan, pengembalian fokus, serta scroll lock.
- Membuka detail menandai notifikasi dibaca; tombol massal menandai semua notifikasi milik pengguna.
- Label dan pesan sistem Indonesia/Inggris. Nama kegiatan dan alasan admin dipertahankan sesuai sumber.
- Loading, empty state, error dengan retry, dan alert Lime setelah operasi berhasil.

## Database dan aktivasi

Backend yang sudah ada menggunakan PostgreSQL. Jalankan `npm run db:migrate` dari `backend` dengan konfigurasi database Anda sendiri. Migrasi baru: `backend/db/008_student_notifications.sql`. Migrasi tidak dijalankan oleh agent karena memuat konfigurasi `.env`.

Trigger mencatat perubahan status pada `student_achievements` sebagai event tersendiri. Event hanya muncul untuk perubahan setelah migrasi; tidak membuat riwayat atau data contoh palsu. Tidak menambahkan halaman/API admin. Perubahan status lewat alur admin yang ada atau SQL akan ditangkap trigger. Notifikasi tetap menyimpan nama, alasan, dan waktu kejadian walau pengajuan kemudian diedit.

Endpoint (autentikasi mahasiswa wajib):

- `GET /api/student/notifications?search=&category=&read=all&page=1`
- `PATCH /api/student/notifications/:id/read` dengan body `{}`
- `PATCH /api/student/notifications/read-all` dengan body `{}`

Semua query dibatasi pemilik dari sesi server, bukan ID pengguna dari frontend. Ringkasan menghitung seluruh notifikasi, sedangkan pagination mengikuti filter.
