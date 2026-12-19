# Verifikasi Prestasi admin

Software — halaman kerja internal, bukan landing page.
Desain Bento Grid sesuai brief: Dark Slate #1F2937, Lime #A3E635, White #FFFFFF, Light Gray #F3F4F6, Plus Jakarta Sans. Empat ringkasan dengan proporsi bervariasi, tabel sebagai card utama, panel pemeriksaan dengan card mahasiswa/informasi/deskripsi/dokumen/keputusan. Tidak menambahkan hero pemasaran atau efek yang mengganggu pemeriksaan dokumen.

Voice: administratif, ringkas, berorientasi pemeriksaan. Tidak membuat fakta atau data produksi rekaan.

## Alur
- Daftar hanya Pending, urutan terlama dahulu, pencarian nama prestasi/mahasiswa/NIM, kategori dan rentang tanggal pengajuan UTC, pagination server-side.
- Ringkasan global: Pending, telah diperiksa (Verified + Rejected), Verified dan Rejected. Bukan jumlah historis semua aksi admin.
- Tanggal pengajuan menggunakan created_at karena skema yang tersedia belum memiliki waktu pengajuan ulang terpisah.
- Detail memuat dokumen saat dibuka, mendukung PDF/gambar dan unduh/buka melalui Blob URL lokal.
- Keputusan memiliki langkah konfirmasi. Penolakan wajib alasan, maksimum 3.000 karakter, divalidasi klien dan server.
- PATCH hanya untuk admin dan hanya untuk Pending; optimistic concurrency memakai teks updated_at utuh agar presisi PostgreSQL tidak hilang. Konflik mengembalikan HTTP 409.
- Sesudah kegagalan menyimpan, admin harus membuka ulang detail untuk menghindari keputusan ganda setelah respons jaringan ambigu.
- Trigger status yang sudah ada pada migrasi 008 meneruskan hasil dan alasan penolakan ke notifikasi mahasiswa, atomik bersama UPDATE. Tidak membuat notifikasi duplikat di service.

## Integrasi
- GET /api/admin/verification
- GET /api/admin/verification/:id
- PATCH /api/admin/verification/:id dengan status, rejectionReason, version.
- Backend mengikuti PostgreSQL yang sudah ada. Tidak migrasi database, tidak menjalankan backend server, tidak membaca/mengubah .env.
- Menu Data Prestasi dan endpoint read-only sebelumnya tidak diubah. Hanya wiring Verifikasi ditambahkan pada layout/routing bersama.
