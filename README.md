# Student Portfolio — Fakultas Sains dan Teknologi, UIN Syarif Hidayatullah Jakarta

Aplikasi portofolio digital mahasiswa untuk mendokumentasikan prestasi, organisasi, dan pelatihan/seminar, lalu menampilkannya sebagai portofolio publik yang dapat dibagikan. Aplikasi terdiri dari dua portal:

- **Portal Mahasiswa** — mengelola profil, prestasi, organisasi, pelatihan/seminar, portofolio digital, favorit, notifikasi, dan pengaturan akun.
- **Portal Admin** — memverifikasi prestasi, meninjau data mahasiswa, menghasilkan laporan/statistik, memantau aktivitas, dan mengelola pengaturan admin.

Frontend (React) dan backend (Rust + Axum) berjalan terpisah; frontend memanggil backend melalui prefix relatif `/api`.

---

## Fitur Utama

### Autentikasi & Keamanan
- Registrasi akun mahasiswa, login, dan logout.
- Sesi berbasis **JWT** yang disimpan pada cookie `portfolio_session` dengan atribut `HttpOnly` dan `SameSite=Lax` (atribut `Secure` otomatis aktif saat `NODE_ENV=production`).
- **Otorisasi berbasis role** (`mahasiswa`/`admin`); route mahasiswa dan admin dipisah (`/api/student/*` dan `/api/admin/*`).
- **Lupa Password via SMTP**: pengguna meminta tautan reset, sistem mengirim email berisi token sekali pakai (token disimpan sebagai hash dengan masa berlaku), lalu password baru disimpan sebagai hash **bcrypt**.
- Validasi input di sisi server dan pencegahan akses lintas pengguna pada data mahasiswa.

### Portal Mahasiswa
- **Dashboard** ringkasan aktivitas dan statistik pribadi.
- **Profil** mahasiswa (nama, NIM, email, program studi, fakultas, telepon, alamat, bio, foto) dengan validasi pasangan fakultas–program studi.
- **Prestasi**: tambah, ubah, hapus, dan lihat detail; dilengkapi kategori, level, penyelenggara, tanggal, penghargaan, deskripsi, serta unggahan sertifikat/foto; alur status `Pending` → `Verified`/`Rejected`.
- **Organisasi**: CRUD riwayat organisasi (jabatan, periode, deskripsi, dokumentasi).
- **Pelatihan/Seminar**: CRUD kegiatan beserta sertifikat.
- **Portofolio digital**: pratinjau portofolio publik, pengaturan visibilitas, **QR Code** portofolio, serta tombol **Cetak / Simpan PDF** (melalui dialog cetak peramban).
- **Portofolio Favorit**: menandai portofolio mahasiswa lain, menelusuri/menemukan portofolio, dan melihat daftar favorit.
- **Notifikasi**: pemberitahuan perubahan status prestasi (verified/rejected), tandai satu atau semua sudah dibaca.
- **Pengaturan**: preferensi bahasa (Indonesia/Inggris) serta ubah password.

### Portal Admin
- **Dashboard** ringkasan statistik sistem.
- **Data Mahasiswa**: daftar dan detail mahasiswa.
- **Verifikasi Prestasi**: antrean, detail, serta aksi **verifikasi** atau **reject** (dengan alasan).
- **Prestasi, Organisasi, dan Pelatihan**: peninjauan data lintas mahasiswa.
- **Statistik & Laporan**: filter berdasarkan program studi, kategori, dan rentang tanggal, lalu **Cetak Laporan** (jendela cetak) dan **Export ke Excel** (berkas `.xlsx`).
- **Portofolio Favorit**: pengelolaan favorit dari sisi admin.
- **Log Aktivitas**: riwayat audit aksi (login/create/update/delete/verify/reject) beserta detail dan penyembunyian entri.
- **Pengaturan Admin**: preferensi dan ubah password.

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| **Frontend** | React 19, React DOM, Vite 6, JavaScript/JSX, Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React, Plus Jakarta Sans (`@fontsource`) |
| **Backend** | Rust, Axum 0.8, Tokio, Serde/`serde_json`, `jsonwebtoken` (JWT), `bcrypt`, `tower-http` (CORS/trace/limit), `dotenvy`, `chrono`, `uuid`, `base64`, `sha2` |
| **Database** | libSQL/Turso (`libsql`) — remote Turso atau file lokal (`file:portfolio.db`) |
| **Email / SMTP** | `lettre` (SMTP transport, TLS) untuk Lupa Password |
| **Export & Cetak** | ExcelJS (export `.xlsx`), dialog cetak peramban (`window.print`) & jendela cetak untuk laporan, `qrcode` untuk QR Code portofolio |

---

## Struktur Proyek

```text
ProjectUasPemrograman/
├── README.md
├── LICENSE
├── UASGenap.pdf
├── package.json                # skrip root: dev, build, test (frontend + backend)
├── package-lock.json
├── .gitignore
├── AGENTS.md
├── backend-rust/               # API Rust (Axum + libSQL/Turso)
│   ├── Cargo.toml
│   ├── Cargo.lock
│   ├── .env.example            # contoh environment (JANGAN commit .env asli)
│   ├── migrations/             # 001_initial.sql … 005_remove_admin_display_preferences.sql
│   ├── seeds/seed.sql          # data awal
│   └── src/
│       ├── main.rs             # entry point server HTTP (bind 0.0.0.0:3001)
│       ├── lib.rs
│       ├── db.rs               # koneksi libSQL/Turso + migrasi otomatis
│       ├── auth.rs             # register/login/logout, lupa & reset password
│       ├── public.rs           # endpoint portofolio publik
│       ├── student.rs          # endpoint portal mahasiswa
│       ├── admin.rs            # endpoint portal admin
│       └── bin/
│           ├── migrate.rs      # binary migrasi
│           └── seed.rs         # binary seed data + akun admin
├── frontend/                   # SPA React + Vite
│   ├── package.json
│   ├── README.md
│   ├── vite.config.js          # proxy /api → http://127.0.0.1:3001
│   ├── index.html
│   └── src/
│       ├── pages/              # auth/ · student/ · admin/
│       ├── components/         # common, layout, dashboard, achievements, verification, …
│       ├── services/           # client API + service per fitur
│       ├── contexts/           # state autentikasi & bahasa
│       ├── hooks/
│       ├── routes/
│       └── utils/              # validasi, i18n, export laporan, dsb.
└── docs/
    ├── design.md
    ├── PRD-migrasi-backend-rust.md
    ├── admin-verification-update.md
    ├── api-documentation/README.md
    ├── (dokumen desain fitur: dashboard, prestasi, organisasi, dll.)
    └── archive/                # dokumen lama / era sebelumnya
```

---

## Prasyarat & Instalasi Lokal

**Prasyarat:**
- **Node.js 18+** dan **npm** (untuk frontend & skrip root).
- **Rust (toolchain stable)** dan **Cargo** (untuk backend).
- Akun **Turso** (opsional — dapat memakai file database lokal saat pengembangan).

**Langkah instalasi:**

```bash
# 1. Clone repository
git clone <URL_REPOSITORY> ProjectUasPemrograman
cd ProjectUasPemrograman

# 2. Pasang dependency frontend dan tooling root
npm install --prefix frontend
npm install

# 3. Siapkan konfigurasi backend
cp backend-rust/.env.example backend-rust/.env
#     lalu isi nilai pada backend-rust/.env (lihat tabel di bawah)
```

### Environment Variable (backend)

Salin `backend-rust/.env.example` menjadi `backend-rust/.env`. Nilai contoh di bawah adalah **placeholder aman**, bukan kredensial asli.

| Variabel | Wajib | Deskripsi | Contoh placeholder |
|---|---|---|---|
| `TURSO_DATABASE_URL` | Ya | URL libSQL/Turso. Boleh file lokal atau URL remote. | `file:portfolio.db` / `libsql://<db>.turso.io` |
| `TURSO_AUTH_TOKEN` | Remote | Token auth Turso. Kosongkan bila memakai file lokal. | *(kosong)* |
| `JWT_SECRET` | Ya | Rahasia penandatanganan JWT. Wajib nilai acak yang kuat. | `change-me-with-a-strong-random-secret` |
| `NODE_ENV` | Tidak | Set `production` untuk mengaktifkan cookie `Secure`. | `development` |
| `SMTP_HOST` | Opsional | Host SMTP untuk email Lupa Password. | `smtp.gmail.com` |
| `SMTP_PORT` | Opsional | Port SMTP (default `587`). | `587` |
| `SMTP_USER` | Opsional | Username/akun SMTP. | `nama@email.com` |
| `SMTP_PASS` | Opsional | Password / **App Password** SMTP. | *(rahasia — jangan di-commit)* |
| `SMTP_FROM` | Opsional | Alamat pengirim email. Jika kosong, memakai `SMTP_USER`. | `nama@email.com` |
| `FRONTEND_URL` | Opsional | Base URL frontend untuk menyusun tautan di email (default `http://localhost:5173`). | `http://localhost:5173` |
| `SEED_ADMIN_EMAIL` | Opsional | Email akun admin untuk binary `seed`. | `admin@example.com` |
| `SEED_ADMIN_PASSWORD` | Opsional* | Password akun admin untuk binary `seed` (**wajib** saat menjalankan `seed`). | *(rahasia — jangan di-commit)* |

> **Catatan port:** Server HTTP **tidak** membaca variabel `PORT`. Backend selalu *bind* ke **`0.0.0.0:3001`** (lihat `backend-rust/src/main.rs`).

---

## Cara Menjalankan Aplikasi

### Menjalankan Backend (Rust)

```bash
cd backend-rust
cargo run
```

Saat start, server otomatis:
- menghubungkan ke Turso/libSQL remote bila `TURSO_DATABASE_URL` berupa URL remote, atau ke file lokal (mis. `file:portfolio.db`) bila URL tidak diset/di-set ke `file:...`;
- menerapkan migrasi `001`–`005` secara otomatis;
- mendengarkan pada `http://127.0.0.1:3001` (endpoint health: `GET /api/health`).

**Opsional — isi data awal / akun admin:**

```bash
# Terapkan migrasi saja
cargo run --bin migrate

# Seed data awal + buat/perbarui akun admin (memerlukan SEED_ADMIN_PASSWORD)
cargo run --bin seed
```

> Tanpa `SEED_ADMIN_PASSWORD`, binary `seed` akan berhenti dengan pesan error. Isi variabel tersebut pada `.env` terlebih dahulu.

### Menjalankan Frontend (Vite)

```bash
# Dari root proyek
npm run dev --prefix frontend
```

Dev server Vite menyajikan aplikasi dan mem-proxy seluruh permintaan `/api` ke `http://127.0.0.1:3001`.

**Menjalankan keduanya sekaligus** (backend + frontend) dari root:

```bash
npm run dev
```

---

## Pengujian & Build Produksi

```bash
# Test frontend (Node test runner) + backend (cargo test)
npm test

# Hanya salah satu
npm run test:frontend
npm run test:backend

# Build produksi frontend
npm run build --prefix frontend
```

- **`npm test`** menjalankan `test:frontend` lalu `test:backend`. Test frontend mencakup util, i18n/label bahasa, validasi form, serta pembentukan laporan/export; test backend mencakup migrasi, seed, dan query utama terhadap skema.
- **`npm run build --prefix frontend`** menghasilkan bundel produksi di `frontend/dist/`.

---

## Dokumentasi Pendukung

- [`frontend/README.md`](frontend/README.md) — ringkasan frontend dan skrip singkat.
- [`docs/design.md`](docs/design.md) — catatan desain aplikasi.
- [`docs/api-documentation/README.md`](docs/api-documentation/README.md) — dokumentasi API.
- [`docs/PRD-migrasi-backend-rust.md`](docs/PRD-migrasi-backend-rust.md) — PRD migrasi backend ke Rust.
- [`docs/admin-verification-update.md`](docs/admin-verification-update.md) — catatan pembaruan alur verifikasi admin.
- [`docs/archive/`](docs/archive/) — dokumen lama/era sebelumnya.
- [`UASGenap.pdf`](UASGenap.pdf) — berkas spesifikasi/soal UAS.

---

## Tim Pengembang & Catatan Keamanan

### Tim Pengembang

| Nama | NIM |
|---|---|
| _(isi nama anggota 1)_ | _(isi NIM)_ |
| _(isi nama anggota 2)_ | _(isi NIM)_ |
| _(isi nama anggota 3)_ | _(isi NIM)_ |

- **Mata Kuliah:** _(isi nama mata kuliah)_
- **Dosen Pengampu:** _(isi nama dosen pengampu)_
- **Program Studi:** _(isi program studi)_
- **Fakultas:** Fakultas Sains dan Teknologi, UIN Syarif Hidayatullah Jakarta

### Catatan Keamanan

- **Jangan commit** file `backend-rust/.env` maupun kredensial apa pun (`JWT_SECRET`, `TURSO_AUTH_TOKEN`, `SMTP_PASS`, `SEED_ADMIN_PASSWORD`).
- Gunakan **App Password** (bukan password akun utama) bila memakai **SMTP Gmail**.
- Ganti `JWT_SECRET` dan password default dengan nilai kuat sebelum men-deploy.
- Set `NODE_ENV=production` di lingkungan produksi agar cookie sesi memakai atribut `Secure`.
