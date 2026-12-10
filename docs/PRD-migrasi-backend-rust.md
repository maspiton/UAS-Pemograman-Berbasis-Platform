# PRD Teknis: Migrasi Backend Node.js ke Rust/Axum dan Turso/libSQL

**Status:** Completed technical PRD / ready for implementation  
**Target:** `backend-rust/`  
**Baseline:** Backend Node.js pada `backend/` dan frontend React pada `frontend/`  
**Frontend change:** Tidak diperbolehkan

## 1. Ringkasan & Tujuan Fitur

Aplikasi portofolio mahasiswa saat ini menggunakan React/Vite pada frontend dan Node.js/Express/PostgreSQL pada backend. Backend akan dimigrasikan ke Rust agar lebih ringan, type-safe, dan dapat menggunakan Turso/libSQL sebagai database terkelola.

Migrasi harus transparan bagi frontend. Frontend tetap memanggil `/api/<path>` dengan `credentials: 'include'`, sehingga backend Rust wajib mempertahankan path, method HTTP, query parameter, nama field JSON camelCase, status code utama, format error, cookie, dan aturan akses yang sudah dipakai backend Node.js.

### Tujuan

1. Membuat backend baru secara terpisah di `backend-rust/` menggunakan Axum + Tokio.
2. Menggunakan crate `libsql` untuk Turso/libSQL.
3. Menggunakan `serde`/`serde_json` untuk serialisasi dan `jsonwebtoken` untuk JWT.
4. Menggunakan JWT yang disimpan dalam HTTP-only cookie `portfolio_session`.
5. Mempertahankan seluruh fitur mahasiswa, admin, autentikasi, reset password, notifikasi, audit, upload metadata, favorit, dan portofolio restricted.
6. Menyediakan migration schema libSQL yang repeatable/idempotent dan seed data awal.
7. Tidak melakukan migrasi data lama PostgreSQL localhost.
8. Menyediakan pengujian kontrak Node.js vs Rust sebelum cutover.

### Non-goals

- Tidak mengubah source frontend React.
- Tidak memindahkan metadata file ke object storage.
- Tidak menghapus backend Node.js sebelum parity dan smoke test selesai.
- Tidak melakukan sinkronisasi data produksi PostgreSQL lama.
- Tidak mengubah desain produk atau menambah endpoint di luar kontrak yang ada.

## 2. Ruang Lingkup

### In scope

- HTTP server Axum dan runtime Tokio.
- Database Turso/libSQL dan migration/seed.
- JWT authentication melalui cookie.
- Role `admin` dan `mahasiswa`.
- Seluruh route pada `backend/src/routes/index.js`.
- Validasi payload, query, ID, tanggal, enum, file Base64, dan concurrency version.
- Notifikasi status achievement.
- Audit login dan perubahan achievement.
- CORS, credentials, cookie security, rate limiting, body limit, dan error handling.
- Unit, integration, route, contract, dan smoke testing.

### Out of scope

- Migrasi data lama.
- Object storage atau CDN.
- Perubahan kontrak frontend.
- Fitur realtime.
- Perubahan visual UI.

## 3. User Roles & Permissions

| Role | Hak akses |
|---|---|
| Publik | Health check, register, login, forgot/reset password, logout, dan portofolio dengan visibility `public`. |
| Mahasiswa | Dashboard, profil, achievement, organisasi, pelatihan/seminar, portofolio sendiri, favorit, notifikasi, dan pengaturan miliknya sendiri. |
| Admin | Dashboard admin, daftar mahasiswa, seluruh data administratif, verification, laporan, favorit admin, activity log, dan pengaturan admin. |

Semua resource mahasiswa wajib diperiksa berdasarkan `user_id` di backend. Frontend tidak dianggap sebagai boundary keamanan.

### Aturan visibility portfolio

- `public`: dapat dilihat tanpa login.
- `private`: hanya owner yang dapat melihat.
- `restricted`: owner dan pengguna dengan email pada `allowedEmails` yang dapat melihat.
- Email dibandingkan setelah trim dan lowercase.
- Akses yang tidak diizinkan menghasilkan HTTP 403 dengan pesan yang kompatibel.

## 4. Arsitektur Target

```text
frontend React
    │ fetch('/api/...', { credentials: 'include' })
    ▼
Axum Router (/api)
    ├── CORS + body limit + tracing + rate limit
    ├── JWT cookie middleware
    ├── role middleware
    ├── handlers/controllers
    ├── services / transaction orchestration
    ├── repositories / libsql queries
    └── DTO serde ↔ database rows
             │
             ▼
       Turso/libSQL
```

Struktur minimum yang direkomendasikan:

```text
backend-rust/
├── Cargo.toml
├── .env.example
├── migrations/
│   ├── 001_initial.sql
│   └── 002_indexes_and_triggers.sql
├── seeds/
│   └── seed.sql
├── src/
│   ├── main.rs
│   ├── app.rs
│   ├── config.rs
│   ├── db.rs
│   ├── error.rs
│   ├── auth/
│   ├── middleware/
│   ├── models/
│   ├── dto/
│   ├── validation/
│   ├── repositories/
│   ├── services/
│   ├── handlers/
│   └── routes.rs
└── tests/
```

### Komponen teknis

- **Axum:** routing, extractors, response, middleware.
- **Tokio:** async runtime.
- **libsql:** koneksi Turso/libSQL dan transaksi.
- **serde/serde_json:** DTO JSON, attachment metadata, JSON columns.
- **jsonwebtoken:** encode/decode JWT.
- **Password hashing:** gunakan crate password hashing yang kompatibel dengan hash existing/design target, misalnya Argon2id atau bcrypt sesuai keputusan implementasi; format harus konsisten antara register, login, reset, dan change password.
- **Cookie:** HTTP-only cookie dengan atribut yang sama seperti baseline.
- **Tracing:** structured logging tanpa membocorkan password, JWT, atau Base64 file.

## 5. Strategi Autentikasi dan Otorisasi

Cookie harus bernama `portfolio_session`. JWT disimpan di cookie, bukan di localStorage.

### Cookie

```text
Name:     portfolio_session
HttpOnly: true
Secure:   ENV production ? true : false
SameSite: Lax
Path:     /
```

Login mengirim `Set-Cookie`. Frontend tidak membaca cookie secara langsung; browser mengirimkannya otomatis karena `credentials: 'include'`.

### JWT claims minimum

```json
{
  "sub": "123",
  "email": "mahasiswa@example.com",
  "role": "mahasiswa",
  "iat": 1710000000,
  "exp": 1710604800,
  "jti": "unique-token-id"
}
```

- `sub` adalah `users.id`.
- `role` hanya `admin` atau `mahasiswa`.
- `exp` wajib diverifikasi.
- `jti` dipakai untuk lifecycle/revocation bila session invalidation diperlukan.
- Secret, issuer, audience, dan durasi berasal dari environment.
- JWT invalid/expired/missing menghasilkan 401.
- JWT valid tetapi role salah menghasilkan 403.

### Persistence session

Tabel `sessions` tetap dipertahankan sebagai metadata sesi JWT agar logout, password change, dan invalidation dapat dilakukan server-side. `token_hash` menyimpan hash token/JTI, bukan plaintext JWT. Backend dapat menandai atau menghapus session saat logout; query auth harus memeriksa expiry dan status aktif.

Jika implementasi memilih tabel tambahan `jwt_sessions` atau `token_revocations`, keputusan tersebut harus didokumentasikan dalam migration dan tidak boleh mengubah API.

## 6. Functional Requirements & User Stories

### FR-AUTH — autentikasi

- **Sebagai mahasiswa, saya ingin mendaftar, agar dapat membuat portofolio.**
  - AC: payload valid membuat user role `mahasiswa` dan response HTTP 201 `{ message }`.
  - AC: email disimpan lowercase.
  - AC: NIM dan email duplicate ditolak.
- **Sebagai pengguna, saya ingin login dengan cookie, agar frontend tidak perlu menyimpan token.**
  - AC: response mengandung `{ user }` dan `Set-Cookie: portfolio_session=...`.
- **Sebagai pengguna, saya ingin reset password, agar dapat memulihkan akun.**
  - AC: email tidak terungkap terdaftar/tidaknya; token expired atau invalid ditolak.

### FR-STUDENT — data mahasiswa

- **Sebagai mahasiswa, saya ingin mengelola profil, agar informasi portofolio selalu terbaru.**
- **Sebagai mahasiswa, saya ingin CRUD achievement, organisasi, dan training, agar seluruh pengalaman terdokumentasi.**
- **Sebagai mahasiswa, saya ingin mengatur visibility portfolio, agar dapat mengontrol akses.**
- **Sebagai mahasiswa, saya ingin menyimpan favorit, agar dapat menemukan portofolio mahasiswa lain.**
- **Sebagai mahasiswa, saya ingin membaca notifikasi status achievement, agar mengetahui hasil verifikasi.**

Acceptance criteria umum:

- Resource hanya dapat dibaca/diubah oleh owner.
- Response field mengikuti camelCase frontend.
- Query filter dan pagination konsisten dengan Node.js.
- Attachment tervalidasi sebelum disimpan.

### FR-ADMIN — administrasi

- **Sebagai admin, saya ingin melihat dan memverifikasi achievement, agar data portofolio terpercaya.**
- **Sebagai admin, saya ingin melihat laporan, agar dapat memantau data mahasiswa.**
- **Sebagai admin, saya ingin melihat activity log, agar perubahan dapat diaudit.**
- **Sebagai admin, saya ingin mengatur preferensi akun, agar tampilan dan notifikasi sesuai kebutuhan.**

Acceptance criteria:

- Endpoint admin menolak role mahasiswa dengan 403.
- Verification memakai `version` untuk mencegah overwrite perubahan bersamaan.
- Verification menghasilkan notifikasi dan audit activity.
- Data sensitif/attachment besar tidak dimasukkan penuh ke audit payload.

## 7. Daftar Endpoint API

Semua path menggunakan prefix `/api`. Query filter/pagination dikirim sebagai query string.

### Publik dan autentikasi

| Method | Path | Auth | Response utama |
|---|---|---|---|
| GET | `/health` | Publik | `{ "status": "ok" }` |
| POST | `/auth/register` | Publik | 201 `{ "message": "..." }` |
| POST | `/auth/login` | Publik | `{ "user": User }` + Set-Cookie |
| GET | `/auth/me` | JWT | `{ "user": User }` |
| GET | `/auth/access/admin` | Admin JWT | `{ "message": "...", "user": User }` |
| GET | `/auth/access/mahasiswa` | Mahasiswa JWT | `{ "message": "...", "user": User }` |
| POST | `/auth/logout` | Cookie opsional | `{ "message": "..." }` + clear cookie |
| POST | `/auth/forgot-password` | Publik | `{ "message": "..." }` |
| POST | `/auth/reset-password` | Publik | `{ "message": "..." }` + clear cookie |

### Mahasiswa

| Method | Path | Response utama |
|---|---|---|
| GET | `/student/dashboard` | dashboard summary |
| GET/PUT | `/student/profile` | `{ profile }` |
| GET | `/student/achievements` | list + pagination |
| GET | `/student/achievements/:id` | `{ achievement }` |
| POST/PUT | `/student/achievements[/:id]` | `{ achievement }` |
| DELETE | `/student/achievements/:id` | `{ message }` |
| GET | `/student/organizations` | list + pagination |
| GET | `/student/organizations/:id` | `{ organization }` |
| POST/PUT | `/student/organizations[/:id]` | `{ organization }` |
| DELETE | `/student/organizations/:id` | `{ message }` |
| GET | `/student/trainings` | list + pagination |
| GET | `/student/trainings/:id` | `{ training }` |
| POST/PUT | `/student/trainings[/:id]` | `{ training }` |
| DELETE | `/student/trainings/:id` | `{ message }` |
| GET | `/student/portfolio` | `{ profile, achievements, organizations, trainings, settings }` |
| PUT | `/student/portfolio/settings` | `{ settings }` |
| GET | `/student/favorites` | list + pagination |
| GET | `/student/favorites/discover` | discover list + pagination |
| POST | `/student/favorites` | 201 `{ message }` |
| DELETE | `/student/favorites/:id` | `{ message }` |
| GET | `/student/notifications` | list + pagination |
| PATCH | `/student/notifications/:id/read` | notification/action response |
| PATCH | `/student/notifications/read-all` | action response |
| GET | `/student/settings` | settings/preferences |
| PUT | `/student/settings/preferences` | `{ preferences }` |
| PUT | `/student/settings/password` | `{ message }` |

### Admin

| Method | Path | Response utama |
|---|---|---|
| GET | `/admin/dashboard` | dashboard summary |
| GET | `/admin/students` | student list |
| GET | `/admin/achievements` | achievement list |
| GET | `/admin/achievements/:id` | achievement detail |
| GET | `/admin/verification` | pending/list verification |
| GET | `/admin/verification/:id` | `{ achievement }` |
| PATCH | `/admin/verification/:id` | `{ achievement }` |
| GET | `/admin/organizations` | organization list |
| GET | `/admin/organizations/:id` | organization detail |
| GET | `/admin/trainings` | training list |
| GET | `/admin/trainings/:id` | training detail |
| GET | `/admin/reports` | filtered report |
| GET | `/admin/reports/all` | full report |
| GET | `/admin/favorites` | admin favorite list |
| GET | `/admin/favorites/discover` | discover list |
| POST | `/admin/favorites` | 201 `{ message }` |
| DELETE | `/admin/favorites/:id` | `{ message }` |
| GET | `/admin/activity` | activity list |
| GET | `/admin/activity/:id` | `{ activity }` |
| DELETE | `/admin/activity/:id` | action response |
| GET | `/admin/settings` | admin settings |
| PUT | `/admin/settings/preferences` | preferences response |
| PUT | `/admin/settings/password` | `{ message }` |

### Portofolio publik

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/portfolios/:nim` | Publik/restricted | Portfolio aggregate dengan settings terbatas |

Response detail tiap list harus terlebih dahulu dibekukan melalui contract fixture dari backend Node.js. Field dan bentuk nested object tidak boleh ditebak ketika fixture belum tersedia.

## 8. Contoh Kontrak JSON

### Register

```json
{
  "name": "Siti Aminah",
  "nim": "2200012345",
  "email": "siti@example.com",
  "password": "rahasia123"
}
```

```json
{ "message": "Akun Mahasiswa berhasil dibuat." }
```

### Login

```json
{
  "email": "siti@example.com",
  "password": "rahasia123",
  "role": "mahasiswa",
  "remember": true
}
```

```json
{
  "user": {
    "id": "1",
    "name": "Siti Aminah",
    "nim": "2200012345",
    "email": "siti@example.com",
    "role": "mahasiswa"
  }
}
```

### Achievement create/update

```json
{
  "name": "Juara Kompetisi Nasional",
  "category": "Akademik",
  "level": "Nasional",
  "organizer": "Universitas Contoh",
  "activityDate": "2025-05-10",
  "award": "Juara 1",
  "description": "Kompetisi karya ilmiah.",
  "certificate": {
    "name": "sertifikat.pdf",
    "type": "application/pdf",
    "data": "JVBERi0x..."
  },
  "photos": []
}
```

Response create/update: `{ "achievement": Achievement }`.

### Organization

```json
{
  "organizationName": "BEM Fakultas",
  "position": "Staff",
  "startDate": "2024-01-01",
  "endDate": "2024-12-31",
  "description": "Pengalaman organisasi.",
  "documentation": null
}
```

Response: `{ "organization": Organization }`.

### Training

```json
{
  "name": "Seminar Teknologi",
  "organizer": "Komunitas Teknologi",
  "type": "Seminar",
  "activityDate": "2025-02-20",
  "description": "Seminar pengembangan perangkat lunak.",
  "certificate": null
}
```

Response: `{ "training": Training }`.

### Portfolio settings

```json
{
  "visibility": "restricted",
  "allowedEmails": ["admin@example.com"]
}
```

Response: `{ "settings": { ... } }`.

### Verification decision

```json
{
  "status": "Rejected",
  "rejectionReason": "Dokumen belum dapat diverifikasi.",
  "version": "2025-01-01T10:00:00.000Z"
}
```

Status `Rejected` wajib memiliki `rejectionReason`. Status `Verified` tidak boleh memiliki alasan penolakan.

## 9. Validasi Request

### Autentikasi

- Email: trim, valid, maksimum 254 karakter, lowercase.
- Password register/reset: 8–128 karakter, mengandung huruf dan angka.
- Password change: maksimum 72 byte UTF-8 untuk kompatibilitas bcrypt bila bcrypt dipilih.
- NIM: 5–25 digit.
- Role: `admin` atau `mahasiswa`.
- Reset token: 64 karakter hexadecimal.
- Object request bersifat strict.

### Achievement

- Category: `Akademik`, `Non-akademik`, `Olahraga`, `Seni`, `Teknologi`, `Kewirausahaan`, `Lainnya`.
- Level: `Universitas`, `Regional`, `Nasional`, `Internasional`.
- `activityDate` valid, tahun minimal 1900, tidak melebihi hari ini.
- Certificate maksimum 2 MB.
- Photos maksimum 3, masing-masing maksimum 2 MB.

### Organization

- `organizationName` 3–180 karakter.
- `position` 2–120 karakter.
- `description` maksimum 3000 karakter.
- `endDate` boleh kosong/null, tetapi jika diisi tidak boleh sebelum `startDate`.
- Attachment documentation maksimum 2 MB.

### Training

- `type`: `Pelatihan` atau `Seminar`.
- `name` 3–180 karakter.
- `organizer` 2–180 karakter.
- `description` maksimum 3000 karakter.
- Certificate maksimum 2 MB, PDF/JPEG/PNG.

### Query

- Search sesuai batas modul, maksimum umumnya 180 karakter.
- `page >= 1`.
- `pageSize` maksimum 50.
- Filter enum kosong atau nilai yang diizinkan.
- Rentang tanggal harus `from <= to` atau `startDate <= endDate`.

## 10. Skema Data dan Relasi

### `users`

`id`, `name`, `nim`, `email`, `password_hash`, `role`, `created_at`, `updated_at`.

- `id` primary key.
- `nim` unique dan nullable untuk admin.
- `email` unique lowercase.
- Mahasiswa wajib mempunyai NIM.
- Role hanya `admin` atau `mahasiswa`.

### `sessions`

`id`, `user_id`, `token_hash`, `expires_at`, `created_at`.

- Foreign key ke `users` cascade.
- `token_hash` unique.
- Dipakai untuk lifecycle/revocation metadata JWT.

### `password_resets`

`id`, `user_id`, `token_hash`, `expires_at`, `created_at`.

- Satu reset aktif per user.
- Token hash unique.
- Expired token tidak dapat digunakan.

### `student_profiles`

`user_id`, `study_program`, `faculty`, `phone`, `address`, `bio`, `photo`.

`user_id` primary key dan foreign key cascade.

### `student_achievements`

`id`, `user_id`, `name`, `category`, `level`, `organizer`, `activity_date`, `award`, `description`, `certificate`, `photos`, `status`, `rejection_reason`, `created_at`, `updated_at`.

### `student_organizations`

`id`, `user_id`, `organization_name`, `position`, `start_date`, `end_date`, `description`, `documentation`, `created_at`, `updated_at`.

### `student_trainings`

`id`, `user_id`, `name`, `organizer`, `type`, `activity_date`, `description`, `certificate`, `created_at`, `updated_at`.

### `student_portfolio_settings`

`user_id`, `visibility`, `allowed_emails`, `updated_at`.

### `student_portfolio_favorites`

`student_id`, `portfolio_owner_id`, `created_at`.

Composite primary key `(student_id, portfolio_owner_id)` dan check `student_id <> portfolio_owner_id`.

### `student_notifications`

`id`, `user_id`, `achievement_name`, `category`, `previous_status`, `status`, `rejection_reason`, `read_at`, `created_at`.

### `student_account_preferences`

`user_id`, `language`, `updated_at`.

### `activity_logs`

`id`, `user_id`, `user_name`, `user_role`, `user_identifier`, `action`, `entity_id`, `entity_name`, `before_data`, `after_data`, `occurred_at`, `hidden_at`, `hidden_by`.

### `admin_account_preferences`

`user_id`, `language`, `notifications`, `compact_display`, `updated_at`.

## 11. Mapping PostgreSQL ke SQLite/libSQL

| PostgreSQL | SQLite/libSQL | Implementasi |
|---|---|---|
| `BIGINT GENERATED ALWAYS AS IDENTITY` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Dipakai untuk entity ID yang auto-increment. |
| `BIGINT` | `INTEGER` | Foreign key dan ID. |
| `VARCHAR(n)` | `TEXT` | Panjang ditegakkan di Rust; check dapat ditambahkan. |
| `DATE` | `TEXT` | Selalu `YYYY-MM-DD`. |
| `TIMESTAMPTZ` | `TEXT` | ISO-8601 UTC, misalnya `2025-01-01T10:00:00.000Z`. |
| `JSONB` | `TEXT` | JSON canonical via `serde_json`. |
| `TEXT[]` | `TEXT` | JSON array string, misalnya `["a@example.com"]`. |
| `BOOLEAN` | `INTEGER NOT NULL CHECK (value IN (0,1))` | Mapping Rust `bool` ↔ 0/1. |
| `CHECK` | `CHECK` + validation Rust | SQLite check untuk invariant sederhana. |
| FK cascade | FK cascade | Wajib `PRAGMA foreign_keys = ON`. |
| PL/pgSQL trigger | Service transaction / SQLite trigger | Logic status/audit dipusatkan di service Rust. |

### Catatan migration

- Migration harus memiliki tabel `schema_migrations` atau mekanisme versioning equivalent.
- Setiap migration hanya dijalankan sekali dan aman saat startup berulang.
- DDL tidak boleh bergantung pada fitur PostgreSQL seperti `JSONB`, `NOW()`, `clock_timestamp()`, `IS DISTINCT FROM`, atau `ALTER ... IF NOT EXISTS` yang tidak tersedia secara identik.
- Kolom JSON harus divalidasi sebelum insert/update.
- Index penting dipertahankan untuk owner/date, notification/date, activity/date, action, dan session expiry.

## 12. Upload Metadata Base64/JSON

Bentuk attachment yang dipertahankan:

```json
{
  "name": "foto.png",
  "type": "image/png",
  "data": "iVBORw0KGgo..."
}
```

Metadata disimpan sebagai JSON pada kolom `certificate`, `photos`, `documentation`, atau `photo`.

Validasi wajib:

1. Base64 harus valid.
2. Hasil decode tidak boleh kosong.
3. Ukuran hasil decode maksimum 2 MB.
4. MIME type harus termasuk tipe yang diizinkan.
5. Magic bytes harus sesuai MIME type.
6. Nama file tidak boleh mengandung slash, backslash, NUL, atau control character.
7. Attachment tidak boleh masuk penuh ke audit before/after data.

Frontend tetap dapat membuat Blob dari `data`, menampilkan preview, dan mengunduh file tanpa object storage.

## 13. Notifikasi dan Audit

### Notifikasi

Saat status achievement berubah:

- `Verified` → category `verified`.
- `Rejected` → category `rejected`.
- Status lain → category `status`.

Insert achievement notification harus berada dalam transaction yang sama dengan update status.

### Audit

Action yang didukung:

- `login`
- `create`
- `update`
- `delete`
- `verify`
- `reject`

Audit login dibuat saat sesi/JWT berhasil dibuat. Audit achievement dibuat untuk insert/update/delete dan keputusan verification. `before_data`/`after_data` harus menghilangkan atau meringkas data besar seperti Base64 attachment, misalnya hanya `has_certificate` dan `photo_count`.

Penghapusan activity melalui admin harus mengikuti kontrak service lama: secara default menyembunyikan/mengisi `hidden_at` dan `hidden_by` bila itu merupakan perilaku baseline, bukan menghapus data historis secara permanen.

## 14. Migration Script dan Seed Data

### Script migration

Perintah target yang direkomendasikan:

```text
cargo run --bin migrate
```

Perilaku:

- Membaca `DATABASE_URL` dan `TURSO_AUTH_TOKEN` sesuai mode local/remote.
- Membuat `schema_migrations`.
- Menjalankan SQL berurutan.
- Menggunakan transaction bila didukung oleh operasi migration.
- Gagal dengan jelas bila migration tidak dapat diterapkan.
- Aman dijalankan ulang.

### Script seed

```text
cargo run --bin seed
```

Seed wajib idempotent dan minimal berisi:

- Satu admin.
- Dua atau lebih mahasiswa.
- Profile mahasiswa.
- Achievement Pending, Verified, dan Rejected.
- Organization aktif dan selesai.
- Training dan seminar.
- Portfolio public, private, dan restricted.
- Favorite.
- Notification read dan unread.
- Activity log.

Credential admin menggunakan environment variable seed, misalnya `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD`; jangan commit password production.

## 15. Format Error dan HTTP Status

Format utama yang dibaca frontend:

```json
{
  "message": "Periksa kembali data yang Anda masukkan.",
  "fields": {
    "email": "Masukkan alamat email yang valid."
  }
}
```

Status:

- `200`: read/update/action berhasil.
- `201`: register/create berhasil.
- `400`: validation, query, ID, atau attachment invalid.
- `401`: cookie hilang, JWT invalid, JWT expired, session revoked.
- `403`: role atau visibility tidak mengizinkan.
- `404`: resource tidak ditemukan.
- `409`: duplicate atau optimistic concurrency conflict.
- `413`: body/file melebihi limit.
- `429`: rate limit.
- `500`: internal error tanpa detail sensitif.

`frontend/src/services/api.js` tetap dapat menjalankan `new Error(data.message)` dan membaca `data.fields`.

## 16. Edge Cases dan Security Requirements

- JWT expired, signature invalid, token malformed, role tampered, missing cookie.
- Logout harus menghapus cookie dan menonaktifkan metadata session bila digunakan.
- Password change/reset harus menginvalidasi session lama sesuai policy.
- Login/register/reset/forgot-password rate limited.
- Forgot-password tidak boleh mengungkap email terdaftar.
- Duplicate email/NIM harus menghasilkan error yang dapat ditangani frontend.
- Self-favorite ditolak.
- Resource milik user lain tidak boleh bocor melalui 404/403 yang tidak konsisten tanpa keputusan eksplisit baseline.
- Verification dengan `version` stale ditolak agar perubahan admin lain tidak tertimpa.
- `restricted` tanpa allowed email ditolak.
- Upload spoofed MIME, Base64 invalid, ukuran berlebih, dan signature mismatch ditolak.
- SQL query wajib parameterized.
- JWT secret, Turso URL/token, SMTP credential, dan seed credential tidak boleh hardcode.
- Log tidak boleh memuat password, cookie, JWT, reset token, atau attachment Base64.
- CORS harus mengizinkan origin frontend yang dikonfigurasi, `credentials: true`, method dan header yang diperlukan.
- Body limit endpoint besar harus tetap kompatibel dengan kebutuhan attachment 2 MB dan overhead Base64.

## 17. Tahapan Implementasi

### Fase 1 — baseline

- Jalankan test Node.js/frontend.
- Capture request/response seluruh endpoint.
- Simpan fixture JSON, status, header cookie, error, dan pagination.

### Fase 2 — bootstrap Rust

- Buat `backend-rust/`.
- Inisialisasi Cargo project.
- Tambahkan Axum, Tokio, libsql, Serde, jsonwebtoken, hashing, cookie, tracing, dan testing dependencies.
- Buat config dan error layer.

### Fase 3 — database

- Implementasikan migration schema.
- Aktifkan foreign keys.
- Implementasikan index/check/unique.
- Implementasikan migration runner dan seed runner.

### Fase 4 — authentication/core middleware

- Implementasi JWT encode/decode.
- Cookie extract/set/clear.
- Auth middleware dan role middleware.
- CORS, body limit, rate limiter, error mapping.
- Register, login, me, access, logout, forgot/reset.

### Fase 5 — modul mahasiswa

Implementasikan dashboard, profile, achievements, organizations, trainings, portfolio, favorites, notifications, dan settings secara bertahap. Setiap modul harus memiliki repository, service, DTO, validation, handler, dan test.

### Fase 6 — modul admin

Implementasikan admin dashboard, students, achievements, verification, organizations, trainings, reports, favorites, activity, dan settings.

### Fase 7 — public/restricted portfolio

Uji public tanpa login, private tanpa akses, restricted dengan allowlist, owner access, dan unauthorized access.

### Fase 8 — parity testing

Bandingkan Node.js dan Rust menggunakan fixture. Bandingkan:

- HTTP method/path.
- Status code.
- Response JSON keys dan types.
- camelCase fields.
- Error message/fields.
- Cookie name/attributes.
- Query filter dan pagination.
- Side effect notification/audit.

### Fase 9 — cutover

- Frontend tetap tanpa perubahan.
- Jalankan Rust pada environment staging.
- Jalankan smoke test seluruh endpoint.
- Siapkan rollback ke Node.js.
- Node.js baru dihentikan setelah acceptance criteria terpenuhi.

## 18. Testing & Verification Strategy

### Unit test

- JWT claims, expiry, signature, role.
- Cookie serialization.
- Email/NIM/password validation.
- Date rules dan enum.
- Base64 dan magic bytes.
- Visibility dan permission.
- JSON array serialization.

### Repository/database test

- Migration fresh database.
- Migration rerun.
- Seed rerun.
- Unique/foreign key/check constraint.
- Cascade delete.
- JSON round-trip.
- Transaction rollback.

### Route/integration test

- Authenticated dan unauthenticated request.
- Mahasiswa dan admin.
- Semua method endpoint.
- Invalid payload, missing field, unknown field.
- 401/403/404/409/429/413.
- Achievement → verification → notification/audit.
- Portfolio settings → public/restricted behavior.

### Contract test

Setiap endpoint memiliki fixture baseline Node.js. Test Rust mengirim request yang sama lalu membandingkan response secara structural. Perbedaan hanya boleh terjadi jika terdokumentasi dan tidak memengaruhi frontend.

### Perintah verifikasi

```text
npm run build
npm test
npm run test --prefix frontend
cargo fmt --check
cargo clippy -- -D warnings
cargo test
```

Smoke test harus mencakup seluruh endpoint pada bagian 7.

## 19. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| JWT cookie tidak kompatibel dengan browser/CORS | Pertahankan `credentials`, `SameSite`, `Secure`, `Path`, dan nama cookie; lakukan browser smoke test. |
| Response Rust berbeda dari Node.js | Gunakan fixture contract test sebelum tiap modul dianggap selesai. |
| Perbedaan semantics PostgreSQL/SQLite | Gunakan application validation, check constraint, migration test, dan transaction test. |
| SQLite tidak mendukung PL/pgSQL trigger | Pindahkan notifikasi/audit ke transaction service Rust dan uji atomicity. |
| Base64 meningkatkan ukuran payload | Set body limit terukur, validasi sebelum decode/store, dan test 2 MB boundary. |
| JWT sulit direvoke | Simpan metadata `jti`/hash di tabel session atau revocation dan invalidasi saat logout/password change. |
| Turso unavailable | Timeout, error mapping, retry terbatas, health check, dan observability. |
| Seed credential bocor | Gunakan environment variable dan secret manager. |
| Query pagination berbeda | Bekukan fixture ordering dan index/order clause dari backend Node.js. |
| Password hash tidak kompatibel | Tetapkan algoritma/hash format sebelum implementasi dan uji login/reset/change password. |

## 20. Acceptance Criteria

1. `backend-rust/` dapat dibangun dan dijalankan tanpa memindahkan backend Node.js.
2. Semua endpoint pada bagian 7 tersedia dengan prefix `/api`.
3. Frontend React berjalan tanpa perubahan source.
4. Cookie bernama `portfolio_session` digunakan untuk autentikasi.
5. CORS dan `credentials` kompatibel dengan frontend.
6. Role mahasiswa/admin diterapkan pada semua route yang relevan.
7. JSON request/response dan field camelCase kompatibel dengan baseline.
8. Schema libSQL mencakup semua tabel, kolom, relasi, unique key, default, constraint, dan index penting.
9. Migration dapat dijalankan pada database kosong dan aman saat diulang.
10. Seed data dapat dijalankan ulang tanpa duplikasi.
11. Metadata attachment Base64/JSON dapat dibuat, disimpan, dibaca, dan dipreview frontend.
12. Notifikasi status achievement dan audit activity tercatat atomic.
13. Public/private/restricted portfolio mengikuti aturan akses.
14. Reset password, logout, dan password change menangani invalidation sesuai policy.
15. Error response memiliki `message` dan `fields` bila relevan.
16. Unit, integration, contract, dan smoke test lulus.
17. `npm run build`, `npm test`, test frontend, `cargo test`, dan lint Rust lulus.
18. Rollback ke Node.js tetap tersedia sampai cutover disetujui.

## 21. Definition of Done

Migrasi dianggap selesai apabila seluruh acceptance criteria terpenuhi, seluruh endpoint telah diuji terhadap frontend aktual, schema dan seed terdokumentasi serta reproducible, tidak ada perubahan frontend yang diperlukan, dan hasil contract test Node.js vs Rust disetujui.
