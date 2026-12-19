# Portofolio Favorit mahasiswa

Halaman menu `favorites` mengambil favorit pemilik sesi, menampilkan foto/identitas, jumlah prestasi Verified, pencarian nama/NIM, filter program studi, carousel manual dan konfirmasi hapus. Tidak ada data mahasiswa buatan. Foto kosong diganti inisial.

## Database

Migrasi baru: `backend/db/007_student_favorites.sql`. Jalankan `npm run db:migrate` dari backend setelah koneksi disiapkan. Migrasi belum dijalankan selama pengerjaan; file `.env` tidak diakses.

## API

- `GET /api/student/favorites?search=&studyProgram=` — daftar terfilter, total seluruh koleksi, pilihan program studi.
- `POST /api/student/favorites` dengan `{ "nim": "12345678" }` — simpan portofolio mahasiswa lain yang sedang publik; idempotent. Portofolio privat ditolak dengan 404.
- `DELETE /api/student/favorites/:id` — hapus berdasarkan ID pemilik portofolio, terbatas pada koleksi pemilik sesi.

Tombol Lihat Portofolio membuka halaman `/portfolio/:nim` yang sudah ada. Menjadi favorit tidak melewati aturan visibilitas: saat pemilik mengubah portofolio menjadi privat, item tersebut tidak lagi ditampilkan di tab Portofolio tersimpan dan akses detail langsung oleh akun lain ditolak. Jika pemilik mengubahnya kembali menjadi publik, item akan muncul lagi tanpa perlu menyimpan ulang.

UI penambahan favorit di halaman penelusuran/portofolio belum disisipkan, sesuai batasan hanya mengubah isi Portofolio Favorit. Endpoint simpan siap dipakai oleh fitur tersebut.

## Auto-scrolling carousel

Carousel bergerak kontinu ke kiri pada 28 px/detik menggunakan requestAnimationFrame dan tiga salinan daftar. Posisi dinormalisasi ke salinan tengah tanpa mengubah urutan visual, termasuk saat navigasi mundur. Salinan tambahan dikecualikan dari pembaca layar dan urutan Tab. Total favorit tetap menghitung data asli.

Pause saat hover, fokus keyboard, sentuhan, dialog konfirmasi, atau tab browser tersembunyi. Navigasi manual dan gesture memberi jeda empat detik. Tombol play/pause menyimpan preferensi di localStorage; kegagalan storage tidak menghalangi halaman. Preferensi sistem reduced motion menonaktifkan autoplay dan smooth scroll. Satu kartu tidak diduplikasi atau digerakkan otomatis. Tidak ada perubahan API atau database untuk pembaruan ini.

## Desain

Software UI, bukan landing page. Mengikuti palet klien Dark Slate/Lime/White/Light Gray dan satu font Plus Jakarta Sans. Auto-scrolling carousel mengikuti permintaan terbaru dengan kontrol jeda. Bahasa ringkas dan informatif; tidak ada asumsi pencapaian atau foto stok.

## Pemeriksaan

Unit test memakai database mock dan tidak membutuhkan konfigurasi rahasia. Pengujian visual dengan sesi nyata, integrasi PostgreSQL dan gesture perangkat fisik tetap diperlukan setelah migrasi. Script gate landing-page pada build tanpa sesi membuka login, bukan halaman favorit; tidak dipakai sebagai bukti kelulusan galeri.
