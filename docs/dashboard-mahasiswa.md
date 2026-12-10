# Dashboard mahasiswa

Tahap ini hanya mengisi menu Dashboard. Halaman lain tetap kosong; implementasi sidebar, autentikasi, backend, dan konfigurasi `.env` tidak diubah.

## Tampilan

- Sapaan menggunakan nama pengguna dari sesi login dan NIM bila tersedia.
- Empat statistik: total prestasi, terverifikasi, menunggu verifikasi, dan ditolak.
- Dua ringkasan tambahan: pengalaman organisasi serta pelatihan dan seminar.
- Grafik batang berdasarkan tahun dan distribusi berdasarkan kategori.
- Lima aktivitas terbaru, diurutkan dari waktu terbaru.
- Ringkasan persentase dan jumlah setiap status verifikasi.

Grid desktop memiliki 12 kolom: statistik 3/3/3/3, ringkasan tambahan 6/6, grafik 7/5, dan bagian bawah 7/5. Tablet menggunakan dua kolom untuk statistik; mobile satu kolom. Font serta warna mengikuti `design.md`, tanpa emoji.

## Sumber data dan batas implementasi

Belum ada endpoint atau tabel fitur prestasi, organisasi, pelatihan, dan aktivitas. Karena itu layout saat ini memanggil `Dashboard` tanpa data: statistik ditampilkan sebagai `—`, disertai pemberitahuan bahwa data belum terhubung. Ini berbeda dari data kosong yang telah berhasil diambil, yang akan menghasilkan angka nol. Tidak ada data mahasiswa rekaan atau permintaan ke API yang belum tersedia.

Komponen menerima prop `data` dengan kontrak berikut untuk integrasi tahap selanjutnya:

```js
{
  achievements: [/* { status: 'verified' | 'pending' | 'rejected', year: 2026, category: string } */],
  organizations: [],
  trainings: [],
  activities: [/* { id, title, description, createdAt: ISODateString } */]
}
```

Perhitungan tersedia di `frontend/src/utils/studentDashboard.js`. Grafik menggunakan HTML/CSS dengan tabel data untuk pembaca layar; tidak memerlukan paket grafik atau layanan berbayar.

## Pemeriksaan

- 11/11 tes frontend lulus, termasuk agregasi status, tahun/kategori, serta urutan aktivitas.
- Build produksi berhasil dengan `envDir: false`, tanpa memuat `.env`.
- Preview komponen terisolasi dibangun tanpa koneksi API; screenshot desktop 1440px dan mobile 390px diperiksa.
- Integrasi data nyata belum tersedia dan tidak diklaim selesai. Tampilan grafik berisi data dan sesi login nyata belum diperiksa di browser pada tahap ini.
