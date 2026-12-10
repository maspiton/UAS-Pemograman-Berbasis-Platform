# Struktur Folder Utama

Proyek memisahkan frontend, backend Rust, dan dokumentasi.

```text
student-achievement-portfolio/
├── frontend/          React + Vite
├── backend-rust/      Axum + Tokio + libSQL, migrations, seeds
├── docs/
└── README.md
```

Frontend dan backend berkomunikasi melalui REST API. Simpan rahasia lokal di file `.env` yang tidak di-commit; gunakan `.env.example` sebagai daftar konfigurasi.
