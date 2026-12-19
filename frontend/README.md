# Portal Mahasiswa & Admin — Frontend

Frontend aplikasi portofolio mahasiswa, dibangun dengan **Vite + React 19** (JavaScript/JSX) dan **Tailwind CSS 4**. Aplikasi menyediakan dua portal: **Mahasiswa** (profil, prestasi, organisasi, pelatihan/seminar, portofolio, favorit, notifikasi, pengaturan) dan **Admin** (verifikasi prestasi, data mahasiswa, laporan, aktivitas, pengaturan).

Semua pemanggilan API memakai prefix relatif `/api` (lihat `src/services/api.js`), dengan dev server Vite mem-proxy `/api` ke backend Rust di port `3001`.

## Perintah singkat

Jalankan dari root proyek:

```powershell
npm run dev --prefix frontend      # dev server Vite
npm test --prefix frontend         # test frontend (Node test runner)
npm run build --prefix frontend    # build produksi
```

Untuk panduan instalasi penuh, konfigurasi environment backend, dan cara menjalankan seluruh aplikasi, lihat [`../README.md`](../README.md).
