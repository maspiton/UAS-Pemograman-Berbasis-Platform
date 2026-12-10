# Riwayat aktivitas admin

Halaman hanya diaktifkan pada menu admin `activity`. CSS menggunakan prefix
`activity-` agar tidak memengaruhi halaman lain. Bahasa mengikuti `LanguageContext`.

## Aktivasi database

Jalankan migrasi `backend/db/010_admin_activity.sql` menggunakan koneksi PostgreSQL
yang sudah disiapkan. File ini juga telah didaftarkan di `backend/scripts/migrate.js`.
Migrasi tidak dijalankan oleh implementasi ini karena skrip migrasi aplikasi membaca
konfigurasi `.env`, sedangkan akses file tersebut tidak diizinkan dalam tugas ini.

Audit dimulai setelah migrasi; catatan historis tidak direkayasa atau dibuat ulang.
Trigger merekam login sukses ketika sesi baru dibuat, penambahan, perubahan,
penghapusan, verifikasi, dan penolakan prestasi. Snapshot tidak menyalin isi sertifikat,
foto, password, atau token. Audit tidak memiliki endpoint ubah/hapus.

Identitas pengguna disimpan pada saat tindakan terjadi dan tidak dihapus ketika
record prestasi hilang. Verifikasi mengirim identitas admin melalui setting lokal
transaksi PostgreSQL, bukan state koneksi persisten.

## API

- `GET /api/admin/activity`: `search`, `action`, `userId`, `startDate`, `endDate`,
  `page`, `pageSize` (maksimal 50; default 10).
- `GET /api/admin/activity/:id`: detail dan snapshot sebelum/sesudah.
- Keduanya memerlukan sesi dengan peran `admin`.
- Filter tanggal dan tampilan waktu menggunakan UTC. Tanggal akhir inklusif.
- Lima summary mengikuti filter aktif. Pilihan pengguna diambil dari audit global.
- Urutan terbaru menggunakan waktu dan ID sebagai penentu urutan konsisten.

## Pemeriksaan lokal tanpa konfigurasi environment

Fixture di `frontend/test/admin-activity-review.jsx` hanya untuk review lokal dan
bukan data produksi. Build dengan konfigurasi `frontend/test/admin-activity.vite.config.js`
menggunakan `envDir: false`, tanpa autentikasi atau koneksi database.

Layout dashboard tetap mengikuti desain admin yang ada, bukan layout landing page:
tidak ada hero pemasaran, footer baru, shader, foto stok, atau animasi scroll tambahan.
