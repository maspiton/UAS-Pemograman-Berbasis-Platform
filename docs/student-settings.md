# Pengaturan mahasiswa

## Lingkup

Halaman Pengaturan mahasiswa saja. Integrasi bersama terbatas pada render menu di `StudentLayout`, setter bahasa di `LanguageContext`, registrasi route API, dan penambahan migrasi. Tidak mengubah halaman profil, portofolio, notifikasi, maupun admin.

## Tampilan

- Informasi akun read-only: nama, NIM, program studi, email, tanggal pembuatan akun.
- Keamanan: password lama, baru, konfirmasi; tombol tampil/sembunyikan; validasi field; penyimpanan terpisah.
- Preferensi bahasa Indonesia/Inggris dan pilihan visibilitas Publik/Privat dengan deskripsi konsekuensi.
- Jika sebelumnya memakai akses email terbatas, pilihan tersebut dipertahankan agar tidak diubah diam-diam saat menyimpan bahasa. Halaman ini tidak mengelola daftar email.
- Tombol Simpan Pengaturan menyimpan bahasa dan visibilitas secara atomik. Alert sukses hanya setelah server berhasil.
- Plus Jakarta Sans, Dark Slate, Lime, White, Light Gray; layout card responsif, divider, fokus keyboard dan reduced-motion.

## Penyimpanan dan keamanan

Backend proyek yang ada memakai PostgreSQL; modul ini mengikuti stack tersebut.

- `GET /api/student/settings`: informasi akun dan preferensi, tanpa hash password.
- `PUT /api/student/settings/preferences`: `{ language, visibility }`.
- `PUT /api/student/settings/password`: `{ currentPassword, newPassword, confirmPassword }`.
- Semua endpoint memerlukan sesi mahasiswa. Pemilik akun selalu berasal dari sesi.
- Password diverifikasi dengan bcrypt; input dibatasi 72 byte untuk menghindari pemotongan bcrypt; minimal 8 karakter dengan huruf dan angka.
- Password baru tidak boleh sama. Transaksi mengunci akun dan memeriksa ulang sesi, lalu menghapus sesi perangkat lain serta tautan reset password. Sesi perangkat saat ini dipertahankan.
- Endpoint password dibatasi 5 percobaan per akun per 15 menit.
- Visibilitas memakai `student_portfolio_settings`, sehingga aturan akses portofolio yang ada tetap berlaku.
- Preferensi bahasa disimpan di `student_account_preferences` dan diterapkan melalui konteks bahasa aplikasi serta localStorage ketika pengguna menyimpan. Halaman lain tetap menggunakan dukungan terjemahan masing-masing; modul ini tidak merombak sidebar atau halaman lain.

## Aktivasi

Migrasi baru `backend/db/009_student_settings.sql` didaftarkan dalam script migrasi. Jalankan sendiri `npm run db:migrate` dari `backend` menggunakan konfigurasi database Anda. Agent tidak menjalankan server atau migrasi yang memuat `.env`.

Tidak ada data akun contoh atau tanggal pembuatan yang dibuat-buat. Informasi kosong ditampilkan sebagai Belum diisi.
