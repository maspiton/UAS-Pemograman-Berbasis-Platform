# Pelatihan & Seminar mahasiswa

Modul ini mengikuti stack database PostgreSQL yang sudah digunakan proyek. Tidak mengubah konfigurasi atau modul mahasiswa lainnya.

## Data dan perilaku

- Nama kegiatan, penyelenggara, jenis (`Pelatihan` / `Seminar`), tanggal pelaksanaan, deskripsi, dan satu sertifikat.
- Nama, penyelenggara, jenis, serta tanggal wajib diisi. Sertifikat dapat ditambahkan belakangan untuk mendukung agenda mendatang.
- Sertifikat PDF/JPG/PNG maksimal 2 MB. Backend memeriksa format base64, nama berkas, ukuran, dan signature berkas.
- Tanggal sampai hari ini dihitung sebagai telah diikuti; tanggal setelah hari ini dihitung sebagai akan datang. Perhitungan menggunakan tanggal database.
- Ringkasan mencakup semua data milik mahasiswa, tidak hanya hasil filter. Daftar dipaginasi, diurutkan tanggal terbaru, dan tidak mengirim isi sertifikat; sertifikat hanya diambil melalui detail.
- Pencarian nama/penyelenggara memperlakukan karakter wildcard sebagai teks literal.
- Detail, edit, dan hapus selalu dibatasi oleh ID mahasiswa dari sesi, bukan dari input klien.

## Endpoint

`GET/POST /api/student/trainings`, `GET/PUT/DELETE /api/student/trainings/:id`.

Filter GET: `search`, `type`, `year`, `page`, `pageSize` (default 6, maksimal 50).

## Persiapan database

Migrasi baru: `backend/db/005_student_trainings.sql`, sudah terdaftar di `backend/scripts/migrate.js`.
Pemilik proyek dapat menjalankan `npm run db:migrate --prefix backend` setelah memastikan konfigurasi database sendiri. Migrasi ini tidak dijalankan otomatis dalam pengerjaan fitur.

## Desain

Plus Jakarta Sans 400/500/600/700 sesuai `design.md`; Dark Slate, Lime, White, dan Light Gray. Style menggunakan prefix `training-` agar tidak memengaruhi halaman lain. Pratinjau PDF memakai viewer browser dengan tautan lihat/unduh sebagai fallback. Object URL dibersihkan ketika detail ditutup.
