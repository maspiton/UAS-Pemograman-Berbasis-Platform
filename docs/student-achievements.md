# Prestasi Saya — mahasiswa

Lingkup perubahan hanya konten menu Prestasi Saya, endpoint pendukungnya, dan satu baris penghubung di layout mahasiswa. Modul lain tidak didesain ulang. Palet dan tipografi mengikuti `design.md`.

## Persiapan database

Proyek yang ada menggunakan PostgreSQL (`pg`), bukan MongoDB. Migrasi `backend/db/003_student_achievements.sql` menambahkan tabel khusus dengan kepemilikan akun dan indeks tanggal. Migrasi ini sudah ditambahkan ke runner migrasi yang ada.

Jalankan `npm run db:migrate --prefix backend` sendiri setelah koneksi database siap. Migrasi tidak dijalankan dalam pengerjaan ini dan file `.env` tidak dibaca atau diedit.

## Perilaku

- Tambah, detail, edit, dan hapus dengan konfirmasi.
- Nama, kategori, tingkat, penyelenggara, tanggal/tahun, penghargaan, deskripsi, sertifikat dan foto dokumentasi.
- Status Pending, Verified, Rejected serta alasan penolakan ditampilkan dari database. Mahasiswa tidak dapat mengubah status atau alasan penolakan melalui API.
- Tambah dan edit selalu menjadi Pending; edit menghapus alasan penolakan lama untuk verifikasi ulang.
- Pencarian nama/penyelenggara/penghargaan, filter kategori/tahun/status, pagination 8 entri, dan ringkasan seluruh prestasi milik akun.
- Sertifikat opsional: PDF/JPG/PNG/WebP, maksimal 2 MB. Foto opsional: paling banyak 3, maksimal 2 MB per foto. Data berkas tersimpan dalam JSONB sebagai base64, hanya dikirim pada endpoint detail dan simpan, tidak pada daftar.
- Berkas diunduh sebagai Blob, bukan menjalankan konten dokumen dalam halaman. Backend memeriksa tipe, ukuran dan signature awal berkas. Ini bukan pemindaian malware; penyimpanan objek dan antivirus bisa ditambahkan jika skala/risiko penggunaan meningkat.
- Antarmuka ID/EN, loading, retry, empty state, validasi kolom, dialog native yang menahan fokus dan mengembalikan fokus saat ditutup.
- Tidak ada data prestasi/review/foto stok yang dibuat sebagai data pengguna.

## Layout Modern Premium Data Management

- Header berisi judul, deskripsi dan pengalih bahasa ID/EN.
- Empat summary cards: total (Dark Slate `#1F2937`), terverifikasi (Lime `#A3E635`), pending (White `#FFFFFF`), ditolak (Dark Slate `#1F2937`). Latar utama tetap Light Gray `#F3F4F6`. Semua hitungan berasal dari seluruh prestasi milik mahasiswa, bukan hanya halaman atau filter aktif. Card tingkat tertinggi dan kalkulasi pendukungnya dihapus sesuai revisi terbaru. Grid desktop empat kolom, tablet dua kolom, dan ponsel satu kolom.
- Tombol Tambah Prestasi berada dalam area pengelolaan data, bersama pencarian dan filter kategori/tahun/status.
- Tabel desktop memiliki kolom nama, kategori, tingkat kompetisi, penyelenggara, tanggal lengkap, penghargaan, status, dan aksi. Pada layar lebih sempit, baris ditata ulang dengan label kolom agar tidak memaksa scroll horizontal. Ponsel memakai satu kolom.
- Semua notifikasi, pesan validasi dan alasan penolakan memakai Lime dengan teks Dark Slate. Status juga dibedakan menggunakan teks dan bentuk penanda, bukan warna saja. Aksi hapus memakai Dark Slate dan konfirmasi eksplisit.
- Font tetap Plus Jakarta Sans; warna utama `#1F2937`, `#A3E635`, `#F3F4F6`. Tidak ada perubahan skema database atau kebutuhan migrasi tambahan untuk penyesuaian layout ini.

## Endpoint

Semua endpoint di bawah memerlukan sesi mahasiswa dan membatasi data berdasarkan user ID dari sesi, bukan payload.

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/student/achievements` | Daftar, summary, tahun dan pagination |
| GET | `/api/student/achievements/:id` | Detail dengan lampiran |
| POST | `/api/student/achievements` | Tambah |
| PUT | `/api/student/achievements/:id` | Edit dan reset status |
| DELETE | `/api/student/achievements/:id` | Hapus milik sendiri |

Query daftar: `search`, `category`, `year`, `status`, `page`, `pageSize` (1–50). Parameter SQL terikat; pencarian memperlakukan `%` dan `_` secara literal. Halaman di luar jumlah halaman dijepit ke halaman terakhir oleh server.

## Pemeriksaan

`npm test --prefix backend`, `npm test --prefix frontend`, dan `npm run build` tidak memuat konfigurasi `.env`. Pengujian backend menggunakan dependency injection dan database tiruan, bukan koneksi produksi. Pengujian integrasi database nyata dan alur akun nyata perlu dijalankan setelah migrasi oleh pemilik proyek.

Ini adalah halaman pengelolaan data di aplikasi yang sudah ada, bukan landing page. Hero pemasaran, fotografi stok, shader, footer pemasaran dan section setinggi layar tidak ditambahkan karena mengganggu tugas dan melampaui lingkup. Font Plus Jakarta Sans dan warna klien dipertahankan, bukan diganti melalui deal acak.

### Hasil finish gate

`GATE: FAIL 21 (round 1 of 3)` — gate pada build publik membuka halaman login, bukan konten Prestasi Saya yang memerlukan sesi. Temuan terbuka berada pada halaman login: hero-fill, spill, no-visual, cta, copy-headline, focus-visible (3), moment-none, hero-screen (2), section-height, one-section (2), one-heading, container-edges (5), container. Tidak ada waiver atau perubahan pada login karena pengguna secara eksplisit membatasi pekerjaan ke Prestasi Saya. Gate juga mencatat 13 peringatan pada halaman login; hasil tersebut bukan validasi visual modul prestasi.

Screenshot modul terautentikasi pada 1440/1024/820/768/390 dan pengukuran performa khusus modul belum diverifikasi. Dibutuhkan akun/sesi dan database yang sudah dimigrasikan. Tidak ada klaim GATE PASS. Pemeriksaan unit/API dan build lulus; pengujian SQL terhadap PostgreSQL nyata belum dilakukan.

Pemeriksaan setelah penyesuaian lima cards: 21 tes backend lulus, 22 tes frontend lulus, build produksi berhasil. Gate diulang pada build terbaru: `GATE: FAIL 21 (round 2 of 3)`, tetap membuka login dengan temuan yang sama, tanpa waiver. Login dan menu lain tetap tidak diubah. Tidak ada server, migrasi atau koneksi database nyata yang dijalankan; `.env` tidak diakses.

Revisi terbaru menjadi empat cards: 21 tes backend dan 24 tes frontend lulus; build produksi berhasil. Konfigurasi empat cards dipisahkan dalam `frontend/src/components/achievements/achievementSummaryCards.js` dengan tes jumlah, urutan, warna, ikon dan terjemahan. Gate terakhir: `GATE: OPEN 21 (rounds used up)`; 21 temuan login yang terdaftar di atas tetap terbuka, tanpa waiver. Pemeriksaan ini bukan bukti verifikasi visual Prestasi Saya dalam sesi mahasiswa. Tidak ada migrasi tambahan atau akses `.env`.
