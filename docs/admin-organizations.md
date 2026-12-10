# Data Organisasi admin

Kind: software — halaman kerja admin di dalam aplikasi yang sudah ada.
Desain: warna klien Dark Slate #1F2937, Lime #A3E635, White #FFFFFF, Light Gray #F3F4F6 dan Plus Jakarta Sans sesuai design.md. Bento ringkasan dengan dua kartu utama dan dua kartu pendamping. Tidak menambahkan hero pemasaran, shader, foto stok, scroll moments, atau mengubah sidebar dan halaman lain.

Voice: administratif, ringkas, deskriptif, Indonesia/Inggris; nama, jabatan, dan deskripsi yang dimasukkan mahasiswa tidak diterjemahkan otomatis.

## Data dan batas akses

- GET `/api/admin/organizations`: daftar, pagination, pilihan jabatan, ringkasan global.
- GET `/api/admin/organizations/:id`: detail lengkap dengan dokumentasi asli.
- Seluruh endpoint mewajibkan sesi dengan role admin; tidak ada endpoint tulis.
- Menggunakan tabel `student_organizations` dan `users` yang sudah ada; tidak membutuhkan migrasi.
- Pencarian literal terparameterisasi: nama mahasiswa, NIM, nama organisasi.
- Jabatan: exact match dari pilihan yang tersedia di database.
- Periode: aktif/selesai dan tahun yang beririsan dengan keanggotaan.
- Tanggal aktif menggunakan hari UTC dari server dan dikirim sebagai `isActive`.
- Organisasi berbeda dihitung dari nama setelah trim dan normalisasi huruf kecil. Mahasiswa dihitung berdasarkan ID pengguna.
- Dokumentasi biner hanya dimuat saat membuka detail. Object URL dibersihkan saat dialog ditutup.
- Ringkasan tidak mengikuti filter. Kegagalan API ditampilkan sebagai pesan, bukan data fiktif.

## Pengujian

Tes backend menggunakan database tiruan. Fixture UI menggunakan fetch lokal dan data sintetis, tidak menghubungi backend. Build memakai Vite Node API dengan `envFile: false`; tidak membaca `.env`, menjalankan server, migrasi, atau mengubah koneksi database.

Koneksi database aktual dan pemeriksaan dokumentasi mahasiswa yang nyata tidak dilakukan. Struktur database aplikasi yang sudah ada adalah PostgreSQL; tidak mengganti teknologi database karena di luar scope.

Pemeriksaan landing-page skill tidak sepenuhnya sesuai untuk halaman operasional: header bukan hero satu layar, ringkasan adalah angka API, dan tabel memiliki scroll horizontal di dalam card pada layar sempit agar semua kolom tetap dapat ditinjau.
