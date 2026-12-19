# Portofolio Digital mahasiswa

Halaman hanya membaca data profil, prestasi Verified, organisasi, dan pelatihan yang dimiliki mahasiswa. Tidak mengubah rekam jejak asal.

## Aktivasi

Jalankan `npm run db:migrate` dari folder `backend` setelah koneksi database disiapkan. Migrasi baru: `backend/db/006_student_portfolios.sql`. Migrasi tidak dijalankan otomatis dalam pengerjaan ini dan file `.env` tidak dibaca atau diubah.

## Endpoint

- `GET /api/student/portfolio`: data portofolio pemilik, membutuhkan sesi mahasiswa.
- `PUT /api/student/settings/preferences`: menyimpan visibilitas `private` atau `public` milik pemilik sesi.
- `GET /api/portfolios/:nim`: akses sesuai visibilitas `public` atau `private`; pengguna lain menerima 404 untuk portofolio privat.
- Halaman QR: `/portfolio/:nim`. Hosting produksi perlu fallback SPA ke `index.html`.

Visibilitas bawaan privat. Publik dapat dibuka tanpa sesi. Privat hanya dapat dibuka oleh pemilik yang login; pengguna lain dan pengunjung tanpa sesi menerima respons 404. Halaman privat tidak menampilkan tautan atau QR Code untuk dibagikan, dan portofolio privat tidak muncul di penelusuran maupun daftar favorit mahasiswa lain.

Ekspor PDF dilakukan sepenuhnya di sisi klien melalui dialog cetak peramban (`window.print()` dan aturan `@media print`); tidak ada generator PDF di backend. QR dibuat lokal dengan qrcode, tidak mengirim identitas ke layanan QR eksternal. Data mahasiswa tidak diisi dengan data contoh.

## Batasan pengujian

Build dan unit test dapat dijalankan tanpa `.env`. Integrasi database, akses sesi pengguna nyata, pemindaian lintas perangkat dan hasil cetak fisik perlu diverifikasi setelah migrasi dan deployment. Hasil cetak/PDF mengikuti tata letak cetak peramban; hasil akhir bergantung pada dialog cetak dan pengaturan perangkat pengguna.
