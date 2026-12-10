# Frontend

React + Vite + Tailwind CSS. Tampilan, class styling, teks, URL, dan alur autentikasi dipertahankan.

- `src/components/common/`: form, input, tombol/status, dan konfirmasi sesi yang sudah ada.
- `src/components/layout/`: panel pengantar autentikasi.
- `src/pages/auth/`: Login, Register, ForgotPassword, dan ResetPassword; menggunakan form bersama agar tidak menggandakan kode.
- `src/contexts/`: state autentikasi dan bahasa.
- `src/hooks/useAuth.js`: alur sesi, navigasi History API, submit, serta logout sebelumnya.
- `src/routes/AppRoutes.jsx`: pemilihan halaman, loading, dan konfirmasi sesi.
- `src/services/`: client HTTP serta layanan autentikasi.
- `src/utils/`: validasi form dan kamus terjemahan.
- `src/index.css`: stylesheet sebelumnya, hanya berganti lokasi/nama.

Folder `pages/admin`, `pages/student`, `pages/public`, `components/dashboard`, dan aset disiapkan sebagai kerangka. Halaman dashboard, CRUD, layanan fitur lain, serta `ProtectedRoute` belum dibuat karena fitur tersebut belum ada pada kode sebelumnya. Pemeriksaan role tetap dilakukan backend; UI tetap menampilkan konfirmasi sesi setelah login, bukan dashboard.

```powershell
npm run dev --prefix frontend
npm test --prefix frontend
npm run build --prefix frontend
```

Jalankan dari root proyek. Proxy `/api` tetap diarahkan ke backend di port 3001. Tidak perlu mengubah `.env` untuk refactor ini.
