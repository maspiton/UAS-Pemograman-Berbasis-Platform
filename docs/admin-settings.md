# Pengaturan admin

## Lingkup

Halaman ini hanya tersedia dari menu Pengaturan admin. Empat kartu Bento memuat identitas akun, perubahan password, preferensi bahasa, dan preferensi sistem. Warna mengikuti brief: Dark Slate `#1F2937`, Lime `#A3E635`, White `#FFFFFF`, dan Light Gray `#F3F4F6`. Font, navigasi, dan struktur aplikasi yang sudah ada dipertahankan; halaman ini bukan landing page dan tidak menambahkan hero, efek, atau bagian pemasaran.

Voice: informatif dan langsung; istilah akun konsisten, pesan kesalahan menunjukkan tindakan perbaikan, tanpa data identitas rekaan.

## Penyimpanan dan batasan

- `GET /api/admin/settings`: mengambil identitas dan preferensi admin yang sedang login.
- `PUT /api/admin/settings/preferences`: menyimpan `language`, `notifications`, dan `compactDisplay` per akun.
- `PUT /api/admin/settings/password`: memeriksa password lama, memvalidasi password baru, menggunakan bcrypt, menghapus sesi perangkat lain serta tautan reset, dan mempertahankan sesi aktif. Maksimal lima percobaan per 15 menit.
- Language switcher dan pilihan bahasa mempratinjau bahasa secara langsung. Tombol Simpan Perubahan menyimpan preferensi ke database.
- Reset hanya mengembalikan draft preferensi ke bahasa Indonesia, notifikasi aktif, dan tampilan standar; tidak mengubah password atau identitas dan belum menyimpan sampai tombol Simpan Perubahan ditekan.
- Tampilan ringkas hanya memengaruhi isi Pengaturan, bukan halaman lain.
- Preferensi notifikasi disimpan, tetapi pengiriman notifikasi admin belum tersedia; keterangan ini juga ditampilkan pada kontrol.
- Skema akun tidak memiliki username atau foto admin. Username ditampilkan sebagai belum diisi, avatar memakai inisial nama akun, bukan foto orang lain.
- Versi aplikasi diambil dari `frontend/package.json`.

## Migrasi

`backend/db/011_admin_settings.sql` perlu diterapkan sebelum menggunakan halaman ini. File tersebut sudah didaftarkan pada skrip migrasi proyek. Migrasi database tidak dijalankan dalam pengerjaan ini agar tidak mengakses file `.env`. Administrator database dapat menerapkan SQL langsung melalui koneksi yang sudah tersedia, tanpa mengubah konfigurasi aplikasi.

## Pemeriksaan

Tes unit/integrasi menggunakan database tiruan tanpa memuat konfigurasi lingkungan. Build frontend menggunakan konfigurasi Vite terisolasi dan `envFile: false`, sehingga tidak membaca `.env`. Uji database nyata dan sesi admin nyata memerlukan pemeriksaan lanjutan setelah migrasi diterapkan.

Hasil tes: 92 backend dan 73 frontend lulus. Build produksi berhasil dengan peringatan chunk aplikasi lebih dari 500 kB. Screenshot terisolasi pada 1440 dan 390 diperiksa; fixture tidak mencakup sidebar atau sesi admin asli.

`GATE: FAIL 17 (round 2 of 3)` pada fixture visual. Gate landing-page tidak sesuai struktur halaman pengaturan: menuntut hero, momen pemasaran, `.wrap`, gambar produk, satu bagian per layar, dan maksimal dua aksi. Identitas email fixture juga ditandai sebagai placeholder. Temuan fokus radio ditindaklanjuti dengan radio native yang terlihat. Tidak ada waiver, dan kelulusan gate tidak diklaim. Layout checker berhenti dengan `TypeError: r.sections is not iterable`; pemeriksaan otomatis lima ukuran dan performa belum lengkap.
