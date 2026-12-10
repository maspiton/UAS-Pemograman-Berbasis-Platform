# Sidebar mahasiswa — tahap pertama

Sidebar ditampilkan setelah autentikasi dengan role `mahasiswa`. Admin tetap menggunakan tampilan sesi sebelumnya. Tidak ada perubahan backend atau konfigurasi `.env`.

## Kelompok menu

- **Utama:** Dashboard, Profil Saya.
- **Rekam Jejak:** Prestasi Saya, Pengalaman Organisasi, Pelatihan & Seminar.
- **Portofolio:** Portofolio Digital, Portofolio Favorit.
- **Akun:** Notifikasi, Pengaturan.
- **Keluar:** aksi terpisah di bagian bawah, menggunakan logout API sebelumnya.

Klik menu hanya mengubah penanda aktif dan judul tab. Belum ada URL halaman baru, data dashboard, form profil, maupun konten menu lain. Area utama sengaja kosong sesuai permintaan pengerjaan bertahap.

## File

- `frontend/src/components/layout/StudentLayout.jsx`: kerangka area mahasiswa dan menu mobile.
- `frontend/src/components/layout/StudentSidebar.jsx`: sidebar grouped menu.
- `frontend/src/utils/studentNavigation.js`: daftar kelompok, label, dan ikon.
- `frontend/src/App.jsx`: pemilihan layout hanya untuk sesi mahasiswa.

Desktop mulai 1024px menggunakan sidebar permanen. Di bawahnya tombol menu membuka navigasi layar penuh menggunakan dialog native: fokus terkurung di menu, Escape menutup menu, scroll latar terkunci, dan fokus kembali ke tombol pembuka. Menu bisa digulir pada layar pendek; tombol Keluar tetap di bagian bawah.

Desain menggunakan Plus Jakarta Sans, Dark Slate `#1F2937`, Lime `#A3E635`, Light Gray `#F3F4F6`, serta ikon Lucide tanpa emoji. Tidak ada statistik, badge notifikasi, identitas, atau konten rekaan.

## Verifikasi tahap ini

- Tes frontend: 7/7 lulus; tes backend: 10/10 lulus.
- Build aplikasi berhasil dengan `envDir: false`, tanpa memuat `.env`.
- Preview komponen terisolasi (bukan bypass login aplikasi) berhasil dibangun dan screenshot 1440x900 serta 390x844 diperiksa. Area utama memang kosong; menu desktop tampil utuh dan mobile menampilkan tombol navigasi.
- `GATE: FAIL 12 (round 2 of 3)`. Temuan gate menuntut h1, fakta pemasaran, moment, hero, section, serta container `.wrap` untuk landing page. Elemen tersebut tidak ditambahkan karena pengguna secara eksplisit hanya meminta sidebar dengan konten kosong. Tidak ada waiver atau perubahan checker.
- Screenshot mobile diperiksa dalam keadaan menu tertutup. Interaksi dialog, keyboard, perubahan menu, dan logout dengan sesi nyata belum diuji otomatis di browser pada tahap ini.
