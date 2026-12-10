# Portofolio Digital mahasiswa

Halaman hanya membaca data profil, prestasi Verified, organisasi, dan pelatihan yang dimiliki mahasiswa. Tidak mengubah rekam jejak asal.

## Aktivasi

Jalankan `npm run db:migrate` dari folder `backend` setelah koneksi database disiapkan. Migrasi baru: `backend/db/006_student_portfolios.sql`. Migrasi tidak dijalankan otomatis dalam pengerjaan ini dan file `.env` tidak dibaca atau diubah.

## Endpoint

- `GET /api/student/portfolio`: data portofolio pemilik, membutuhkan sesi mahasiswa.
- `PUT /api/student/portfolio/settings`: visibilitas dan daftar email yang diberi akses.
- `GET /api/portfolios/:nim`: akses sesuai visibilitas; data daftar email tidak dikirim ke pengunjung.
- Halaman QR: `/portfolio/:nim`. Hosting produksi perlu fallback SPA ke `index.html`.

Visibilitas bawaan pribadi. Publik dapat dibuka tanpa sesi. Terbatas memerlukan sesi dengan email yang diberi akses, atau sesi pemilik. UI saat ini mendukung satu email penerima, API maksimal 20.

PDF menggunakan jsPDF. QR dibuat lokal dengan qrcode, tidak mengirim identitas ke layanan QR eksternal. Data mahasiswa tidak diisi dengan data contoh.

## Batasan pengujian

Build dan unit test dapat dijalankan tanpa `.env`. Integrasi database, akses sesi pengguna nyata, pemindaian lintas perangkat dan hasil cetak fisik perlu diverifikasi setelah migrasi dan deployment. PDF saat ini ekspor teks ringkas, belum menyertakan foto, isi sertifikat atau seluruh deskripsi.
