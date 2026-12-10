# Student Portfolio API — Rust backend

Aplikasi memiliki backend Rust di `backend-rust/` dan frontend React/Vite di `frontend/`. Backend menggunakan Axum, Tokio, dan libSQL/Turso. Node.js backend lama sudah dihapus; migrasi yang aktif berada di `backend-rust/migrations/`.

## Konfigurasi backend

Salin `backend-rust/.env.example` menjadi `backend-rust/.env`, lalu isi variabel sesuai environment. Jangan commit `.env` atau credential. `TURSO_DATABASE_URL` dapat menunjuk ke file lokal (`file:portfolio.db`) untuk development atau database Turso; koneksi remote memerlukan `TURSO_AUTH_TOKEN`. `JWT_SECRET` dan `SEED_ADMIN_PASSWORD` harus diatur dengan nilai rahasia yang kuat. Seed admin opsional memakai `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD`.

Jalankan API dari `backend-rust/` dengan Cargo. Migrasi diterapkan saat server mulai; binary `migrate` juga tersedia. Binary `seed` membuat/memperbarui akun admin dari environment.

## Frontend

Frontend berada di `frontend/`; konfigurasi dev Vite menggunakan API relatif `/api`. Install dependencies di folder frontend, lalu gunakan `npm run dev` dan `npm run build`.

## Verifikasi

- `cd backend-rust && cargo build`
- `npm run build --prefix frontend`
- Test frontend tersedia melalui `npm run test --prefix frontend`.
