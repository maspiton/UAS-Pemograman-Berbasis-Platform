# API autentikasi

Endpoint dan format respons dipertahankan dari implementasi sebelumnya.

| Method | Path | Fungsi |
|---|---|---|
| POST | `/api/auth/register` | Register Mahasiswa |
| POST | `/api/auth/login` | Login Mahasiswa/Admin |
| GET | `/api/auth/me` | Identitas sesi aktif |
| POST | `/api/auth/logout` | Hapus cookie sesi di klien; token JWT belum dicabut di server karena belum ada session revocation |
| POST | `/api/auth/forgot-password` | Permintaan email pemulihan |
| POST | `/api/auth/reset-password` | Reset kata sandi |
| GET | `/api/auth/access/admin` | Pemeriksaan akses Admin |
| GET | `/api/auth/access/mahasiswa` | Pemeriksaan akses Mahasiswa |
| GET | `/api/health` | Status proses API |

POST menggunakan `Content-Type: application/json`. Autentikasi memakai cookie sesi `portfolio_session` HttpOnly, bukan Bearer JWT.

- Register: `name`, `nim`, `email`, `password`, opsional `confirmPassword`. Role publik selalu `mahasiswa`.
- Login: `email`, `password`, `role` (`mahasiswa` / `admin`), opsional `remember` (boolean).
- Forgot password: `email`; respons generik tanpa membocorkan token atau keberadaan akun.
- Reset password: `token`, `password`, opsional `confirmPassword`.

Tidak ada endpoint baru untuk folder fitur yang masih kosong. Rincian keamanan dan konfigurasi manual ada di `../../README.md`.
