# Struktur Folder Frontend

Frontend menggunakan **React.js, Vite, dan Tailwind CSS**.

``` text
frontend/
├── public/
│   ├── images/
│   └── favicon.ico
├── src/
│   ├── assets/{images,icons,fonts}/
│   ├── components/{common,layout,dashboard}/
│   ├── pages/
│   │   ├── auth/{Login.jsx,Register.jsx,ForgotPassword.jsx}
│   │   ├── admin/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Students.jsx
│   │   │   ├── StudentDetail.jsx
│   │   │   ├── Achievements.jsx
│   │   │   ├── AchievementDetail.jsx
│   │   │   ├── Verification.jsx
│   │   │   ├── Organizations.jsx
│   │   │   ├── Trainings.jsx
│   │   │   ├── Reports.jsx
│   │   │   ├── FavoritePortfolios.jsx
│   │   │   ├── ActivityLogs.jsx
│   │   │   └── Settings.jsx
│   │   ├── student/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Achievements.jsx
│   │   │   ├── Organizations.jsx
│   │   │   ├── Trainings.jsx
│   │   │   ├── Portfolio.jsx
│   │   │   ├── FavoritePortfolios.jsx
│   │   │   ├── Notifications.jsx
│   │   │   └── Settings.jsx
│   │   └── public/{LandingPage.jsx,PublicPortfolio.jsx}
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   ├── studentService.js
│   │   ├── achievementService.js
│   │   ├── organizationService.js
│   │   ├── trainingService.js
│   │   ├── portfolioService.js
│   │   ├── notificationService.js
│   │   └── reportService.js
│   ├── hooks/{useAuth.js,useDebounce.js}
│   ├── contexts/{AuthContext.jsx,LanguageContext.jsx}
│   ├── routes/{AppRoutes.jsx,ProtectedRoute.jsx}
│   ├── utils/{constants.js,formatDate.js,validators.js}
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## Fungsi Folder

  -----------------------------------------------------------------------
  Folder                              Fungsi
  ----------------------------------- -----------------------------------
  `public/`                           Aset statis yang dapat diakses
                                      langsung.

  `assets/`                           Gambar, ikon, dan font yang diimpor
                                      ke aplikasi.

  `components/`                       Komponen UI yang dapat digunakan
                                      ulang, seperti tombol, tabel,
                                      sidebar, navbar, dan card.

  `pages/`                            Halaman autentikasi, admin,
                                      mahasiswa, dan halaman publik.

  `services/`                         Komunikasi frontend dengan REST API
                                      backend.

  `hooks/`                            Custom React Hooks.

  `contexts/`                         State global, seperti autentikasi
                                      dan pilihan bahasa.

  `routes/`                           Navigasi dan pembatasan akses
                                      berdasarkan login serta role.

  `utils/`                            Fungsi bantuan, konstanta,
                                      pemformatan tanggal, dan validasi.
  -----------------------------------------------------------------------

## Catatan

-   Halaman admin dan mahasiswa dipisahkan agar fitur setiap role lebih
    terorganisasi.
-   Komponen yang digunakan di banyak halaman sebaiknya ditempatkan di
    `components/`.
-   `ProtectedRoute.jsx` membatasi akses halaman sesuai autentikasi dan
    role.
-   `.env.example` hanya berisi contoh nama variabel, bukan token atau
    nilai rahasia.
