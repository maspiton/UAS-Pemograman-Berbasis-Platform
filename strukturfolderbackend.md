# Struktur Folder Backend

Backend menggunakan **Node.js, Express.js, MongoDB Atlas**, dan Mongoose
sebagai ODM.

``` text
backend/
├── src/
│   ├── config/{database.js,cors.js}
│   ├── middlewares/
│   │   ├── authMiddleware.js
│   │   ├── roleMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── errorMiddleware.js
│   ├── modules/
│   │   ├── auth/{auth.controller.js,auth.service.js,auth.routes.js}
│   │   ├── student/{student.model.js,student.controller.js,student.service.js,student.routes.js}
│   │   ├── achievement/{achievement.model.js,achievement.controller.js,achievement.service.js,achievement.routes.js}
│   │   ├── verification/{verification.controller.js,verification.service.js,verification.routes.js}
│   │   ├── organization/{organization.model.js,organization.controller.js,organization.service.js,organization.routes.js}
│   │   ├── training/{training.model.js,training.controller.js,training.service.js,training.routes.js}
│   │   ├── portfolio/{portfolio.controller.js,portfolio.service.js,portfolio.routes.js}
│   │   ├── notification/{notification.model.js,notification.controller.js,notification.service.js,notification.routes.js}
│   │   ├── favorite/{favorite.model.js,favorite.controller.js,favorite.service.js,favorite.routes.js}
│   │   ├── report/{report.controller.js,report.service.js,report.routes.js}
│   │   └── activity/{activity.model.js,activity.controller.js,activity.service.js,activity.routes.js}
│   ├── utils/{generateToken.js,hashPassword.js,fileUpload.js,response.js}
│   ├── routes/index.js
│   ├── app.js
│   └── server.js
├── uploads/
│   ├── certificates/
│   ├── profile_photos/
│   └── documentation/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Fungsi Folder

  -----------------------------------------------------------------------
  Folder                              Fungsi
  ----------------------------------- -----------------------------------
  `config/`                           Konfigurasi koneksi database dan
                                      CORS.

  `middlewares/`                      Autentikasi, otorisasi role, upload
                                      file, dan penanganan error.

  `modules/`                          Kode backend yang dipisahkan
                                      berdasarkan fitur aplikasi.

  `utils/`                            Fungsi bantuan seperti pembuatan
                                      token, hashing password, dan format
                                      response.

  `routes/`                           Menggabungkan route dari setiap
                                      modul.

  `uploads/`                          Penyimpanan file selama
                                      pengembangan lokal.
  -----------------------------------------------------------------------

## Pola File dalam Modul

  -----------------------------------------------------------------------
  File                                Tanggung Jawab
  ----------------------------------- -----------------------------------
  `*.model.js`                        Mendefinisikan schema dan model
                                      MongoDB menggunakan Mongoose.

  `*.controller.js`                   Menerima request, memanggil
                                      service, dan mengirim response.

  `*.service.js`                      Menangani logika bisnis dan
                                      pengolahan data.

  `*.routes.js`                       Mendefinisikan endpoint API dan
                                      menghubungkannya dengan controller.
  -----------------------------------------------------------------------

Tidak semua modul harus memiliki keempat jenis file. Modul seperti
`verification`, `portfolio`, `report`, dan `activity` dapat menggunakan
model dari modul lain atau belum memerlukan model tersendiri pada tahap
awal.

## Catatan Keamanan dan Implementasi

-   Gunakan JWT untuk autentikasi dan bcrypt/bcryptjs untuk hashing
    password.
-   Pendaftaran publik sebaiknya hanya membuat akun dengan role
    `mahasiswa`. Akun `admin` dibuat melalui proses khusus, misalnya
    seeding atau pengaturan pengelola.
-   Simpan URI database dan JWT secret di `.env`; jangan unggah file
    tersebut ke GitHub.
-   `.env.example` aman diunggah selama hanya berisi nama variabel dan
    placeholder.
-   Folder `uploads/` cocok untuk pengembangan lokal. Saat deployment,
    gunakan penyimpanan persisten atau layanan penyimpanan file yang
    sesuai.
-   Simpan metadata atau referensi file di MongoDB. Hindari menyimpan
    file besar sebagai Base64 di dokumen database.
