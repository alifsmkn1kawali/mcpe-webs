# Setup Firebase sekali untuk semua copy website

Satu project Firebase dipakai untuk semua copy/template. Semua website yang memakai config yang sama akan berbagi news dan komentar.

## 1. Buat project

1. Buka https://console.firebase.google.com/
2. Tekan **Add project**.
3. Isi nama project, misalnya `zephyra-community`.
4. Google Analytics boleh dimatikan.

## 2. Aktifkan Authentication

1. Masuk ke project.
2. Buka **Build > Authentication**.
3. Tekan **Get started**.
4. Di tab **Sign-in method**, aktifkan **Google**.
5. Isi support email.

## 3. Aktifkan Firestore

1. Buka **Build > Firestore Database**.
2. Tekan **Create database**.
3. Pilih lokasi terdekat.
4. Pilih **Start in production mode**.

## 4. Ambil Web App config

1. Buka Project Settings (ikon gerigi).
2. Di bagian **Your apps**, pilih Web `</>`.
3. Daftarkan app.
4. Copy nilai `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, dan `appId`.
5. Isi nilai tersebut di `js/firebase-config.js`.

## 5. Isi admin

Di `js/firebase-config.js`, isi email Google admin:

```js
window.ZEPHYRA_ADMIN_EMAILS=['emailadmin@gmail.com'];
```

Di `firebase-firestore.rules`, ganti placeholder:

```js
request.auth.token.email in ['emailadmin@gmail.com'];
```

Nama email harus sama persis di kedua tempat.

## 6. Pasang Rules

1. Di Firebase Console, buka **Firestore Database > Rules**.
2. Copy seluruh isi `firebase-firestore.rules`.
3. Ganti email admin placeholder dengan email asli.
4. Tekan **Publish**.

## 7. Tambahkan domain

Di **Authentication > Settings > Authorized domains**, pastikan domain website, misalnya `*.pages.dev` atau domain custom, sudah diperbolehkan.

Untuk `localhost`, Firebase biasanya sudah ada. Untuk domain hosting final, tambahkan domain tersebut tanpa `https://`.

## 8. Penyimpanan gambar tanpa Firebase Storage

Gambar tidak menggunakan Firebase Storage. Setelah dipilih admin, browser mengubah gambar menjadi WebP, memperkecilnya maksimal 1000px, lalu menyimpan data WebP dalam dokumen news Firestore.

- Maksimum data gambar disiapkan sekitar 700 KB agar tetap aman di bawah batas dokumen Firestore 1 MiB.
- Post lama yang memakai URL eksternal tetap didukung.
- Tidak ada Cloudflare D1, database serverless, atau biaya object storage yang dibutuhkan.

## 10. Hasil

- Guest dapat membuka dan membaca news, poll, serta komentar.
- Login Google diperlukan untuk komentar, reply, dan vote poll.
- Admin dapat memposting format Berita, Pengumuman, Gambar, dan Poll.
- Revisi AI diproses satu kali per batch dan dibatasi RPM/TPM lokal.
- Tombol Bagikan menyalin atau membuka share native.
- Gunakan link `#news/POST_ID` untuk membagikan postingan.
