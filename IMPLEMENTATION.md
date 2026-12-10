software
Desain mengikuti brief: split dua kolom eksplisit, Plus Jakarta Sans 400/500/600/700, slate #1F2937, lime #A3E635, gray #F3F4F6. Pilihan brief mengesampingkan deal acak dan aturan font skill. Ini halaman autentikasi aplikasi, bukan landing page; tidak menambahkan section pemasaran, dashboard mock, shader, atau foto stok yang tidak diperlukan.

## Lingkup dan copy
- Aplikasi: Student Achievement and Portfolio System, Fakultas Sains dan Teknologi, sesuai PDF.
- Pengguna: Admin dan Mahasiswa. Aksi utama: Masuk sebagai Mahasiswa/Admin.
- Voice: informatif, langsung, Bahasa Indonesia; konsisten menggunakan akun, hak akses, kata sandi, mahasiswa. Tidak ada klaim statistik, testimoni, atau identitas mahasiswa rekaan di UI.
- Satu layar desktop: panel pengantar kiri, autentikasi nyata kanan. Mobile: pengantar ringkas di atas, form di bawah; tinggi mengalir agar register tidak terpotong.
- Visual: kartu portofolio konseptual HTML/CSS (bukan layar dashboard atau fitur yang telah diimplementasikan). Entrance satu kali, badge entrance, hover/press tombol, reduced motion.
- Tidak ada aset foto, aset premium, kanonikal domain, atau kontak rekaan yang membutuhkan penggantian.

## Batas implementasi
# Implementasi saat ini

Backend aktif menggunakan Rust, Axum, Tokio, dan libSQL di `backend-rust/`; frontend React berada di `frontend/`. Backend Node.js lama telah dihapus setelah memeriksa bahwa frontend dan backend Rust tidak mengimpor aset atau migrasi darinya. Migrasi database aktif berada di `backend-rust/migrations/`.

Konfigurasi rahasia disediakan melalui `backend-rust/.env` (lokal, jangan commit) berdasarkan `backend-rust/.env.example`. Backend mewajibkan `JWT_SECRET` saat dijalankan; seed mewajibkan `SEED_ADMIN_PASSWORD`.

## Hasil pemeriksaan
- Build Vite berhasil; 10/10 pengujian API dengan database tiruan lolos.
- npm audit root, frontend, backend: tidak ada kerentanan setelah memperbarui Nodemailer dan Zod.
- Screenshot headless desktop 1440 dan mobile 390 diperiksa. Lebar grid desktop diperbaiki agar gap tidak menambah lebar halaman; kontras teks dan ring fokus ditingkatkan. Screenshot lokal ada di `.taste-skill/shots` (diabaikan Git).
- GATE: FAIL 34 (round 1 of 3) pada pemeriksaan awal. Sebagian besar aturan gate ditujukan untuk landing page multi-section (hero terpisah, CTA pengantar, .wrap, footer section, visual, moment, heading pemasaran), sedangkan brief meminta form autentikasi split. Tidak mengubah brief menjadi landing page untuk memenuhi checker. Tidak ada waiver yang ditambahkan. Beberapa temuan nyata (kontras, fokus, heading pengantar, lebar grid) sudah diperbaiki setelah hasil awal; gate penuh belum divalidasi ulang dan tidak diklaim PASS.
- Pemeriksaan penuh 1024/820/768/320, semua interaksi UI dalam browser, dan performance gate belum dituntaskan. PostgreSQL/SMTP nyata belum diuji karena konfigurasi manual pengguna belum dilakukan.
