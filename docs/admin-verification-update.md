# Verifikasi Prestasi admin

Jenis: software — halaman operasional admin, bukan landing page.
Desain: palet klien Dark Slate #1F2937, Lime #A3E635, White #FFFFFF, Light Gray #F3F4F6; Plus Jakarta Sans mengikuti `design.md`. Tidak mengubah sidebar, halaman admin lain, atau konfigurasi lingkungan.

## Susunan

- Header: judul, deskripsi, tombol bahasa Indonesia/Inggris.
- Ringkasan: Pending dan diperiksa sebagai dua kartu utama; Verified dan Rejected sebagai dua kartu pendamping. Angka dari API, progres = diperiksa / (Pending + diperiksa), bukan dari hasil filter.
- Antrean: pencarian, kategori, rentang tanggal UTC, reset filter, perbarui daftar; tabel desktop berubah menjadi kartu pada area kerja yang sempit.
- Pemeriksaan: identitas mahasiswa, rincian, deskripsi, dokumen asli, foto opsional, alasan penolakan, konfirmasi keputusan.
- Kegagalan keputusan: keputusan dikunci agar tidak menimpa pemeriksaan lain; admin bisa memuat ulang detail terbaru.

Voice: administratif, singkat, informatif; istilah Pending, Verified, Rejected konsisten; konten mahasiswa tidak diterjemahkan otomatis.

## Batas desain

Brief meminta halaman kerja Bento Grid di dalam layout aplikasi yang sudah ada. Hero layar penuh, bagian pemasaran, foto stok, efek shader, footer baru, dan scroll moments tidak diterapkan karena bertentangan dengan tujuan pemeriksaan. Pemeriksaan landing-page skill dapat melaporkan ketidaksesuaian struktur ini; laporan tersebut tidak dipakai untuk mengubah halaman menjadi landing page.

## Pengujian tanpa lingkungan privat

- Fixture `frontend/test/verification-review.jsx` menggunakan data sintetis dan fetch lokal, bukan database.
- Konfigurasi fixture memiliki `envDir: false`.
- Build aplikasi memakai Vite Node API dengan `envFile: false` agar tidak membaca `.env`.
- Backend diuji dengan database tiruan; tidak menjalankan server atau migrasi.

Tidak ada nama merek, angka prestasi, foto mahasiswa, sertifikat, atau koneksi database yang dibuat untuk data produksi.
