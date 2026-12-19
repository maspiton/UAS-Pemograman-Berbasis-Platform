# Penataan struktur tanpa perubahan fitur

Refactor mengikuti pembagian folder dalam tiga dokumen struktur yang diberikan, dengan mempertahankan implementasi yang sudah berjalan.

## Pemetaan file

| Sebelumnya | Sekarang |
|---|---|
| `backend/src/auth.js` | `modules/auth/auth.routes.js`, `auth.controller.js`, `auth.service.js`, middleware dan utilitas |
| `backend/src/validation.js` | `backend/src/modules/auth/auth.validation.js` |
| `backend/src/config.js` | `backend/src/config/environment.js` |
| `backend/src/db.js` | `backend/src/config/database.js` |
| `backend/src/mailer.js` | `backend/src/utils/mailer.js` |
| `frontend/src/components/auth/` | `frontend/src/components/common/` dan `components/layout/` |
| `frontend/src/lib/authApi.js` | `frontend/src/services/api.js` dan `authService.js` |
| `frontend/src/lib/authValidation.js` | `frontend/src/utils/validators.js` |
| `frontend/src/i18n.js` | `frontend/src/utils/i18n.js` |
| `frontend/src/styles.css` | `frontend/src/index.css` |
| State dan pemilihan halaman di `App.jsx` | `contexts/`, `routes/AppRoutes.jsx`, dan `pages/auth/` |

Path di tabel backend `modules/`, middleware, dan utilitas berada di `backend/src/`.

## Penyesuaian terhadap struktur referensi

- PostgreSQL, skema SQL, perintah migrasi, hashing bcrypt, sesi cookie, transaksi, expiry, rate limit, dan email pemulihan tetap dipertahankan. Tidak beralih ke MongoDB/Mongoose atau JWT.
- File model Mongoose dan file fitur yang belum diimplementasikan tidak dibuat sebagai kode kosong yang seolah-olah berfungsi. Folder fitur tersebut disediakan dengan `.gitkeep`.
- `ResetPassword.jsx`, validasi autentikasi, mailer, dan utilitas cookie tetap diperlukan oleh fitur sebelumnya meskipun tidak disebut dalam struktur referensi.
- `ProtectedRoute`, `useDebounce`, layanan CRUD, dan halaman nonautentikasi belum diperlukan; menambahkannya bukan bagian refactor ini.
- Favicon/aset yang sudah ada dipertahankan, tidak diganti sekadar untuk menyamakan ekstensi file referensi.
- `package.json`, lockfile, `db/`, `scripts/`, dan tes tetap ada agar perintah pengembangan sebelumnya tidak rusak.
- Dokumen brief asli tetap ada di root. Dokumentasi tambahan ditempatkan di `docs/`.
- Tidak ada file `.env` maupun `.env.example` yang dibuka, dibuat, atau diedit selama penataan ini. Konfigurasi rahasia tetap sepenuhnya dikelola pengguna.

## Verifikasi

- 10 tes backend dan 5 tes frontend lulus setelah refactor awal.
- Build Vite berhasil dengan opsi programatik `envDir: false`, sehingga build tidak memuat `.env`.
- Integrasi database/SMTP nyata dan pemeriksaan visual browser belum dijalankan pada refactor ini.
