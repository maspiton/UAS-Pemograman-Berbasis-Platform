Software — halaman pengelolaan Data Prestasi admin yang sudah login, bukan landing page.
Desain mengikuti brief dan design.md: Dark Slate #1F2937, Lime #A3E635, White #FFFFFF, Light Gray #F3F4F6; Plus Jakarta Sans; sidebar yang ada dipertahankan. Tidak menambahkan hero pemasaran, shader, foto stok, footer baru, atau scroll moment karena tidak sesuai tugas pengelolaan data.

## Lingkup
- Header: Data Prestasi / Achievement Data, deskripsi, switch ID/EN.
- Lima ringkasan global dari database dalam Bento Grid: total besar di kiri, Verified/Pending/Rejected/kategori dalam card pendamping. Satu kolom pada ponsel.
- Panel: pencarian nama prestasi/nama mahasiswa/NIM, kategori/tahun, pengurutan, tabel dan pagination server-side.
- Dialog Bento Grid: card identitas mahasiswa, card informasi prestasi/tanggal/peringkat, card deskripsi, serta card dokumen sertifikat PDF/gambar dan foto dokumentasi. Berkas dapat dibuka dan diunduh menggunakan Blob URL lokal.
- Endpoint khusus admin hanya GET. Tidak ada tombol mengubah status; verifikasi berada di menu lain dan tidak disentuh.

Voice: administratif, ringkas, informatif, tanpa klaim pemasaran; istilah prestasi/mahasiswa/dokumen konsisten. Tidak ada data produksi rekaan, perubahan .env, atau migrasi database.

## Fakta teknis
Backend yang tersedia memakai PostgreSQL (pg) dan student_achievements, sehingga endpoint baru mengikuti penyimpanan yang ada. Migrasi ke MongoDB tidak termasuk lingkup.
Lampiran asli mahasiswa dimuat hanya saat detail dibuka, tidak dimasukkan ke payload tabel.
UASGenap.pdf belum dapat dibaca oleh alat PDF pada sesi ini; implementasi memakai brief pengguna dan design.md.
