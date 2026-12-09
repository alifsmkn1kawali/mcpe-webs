# Zephyra SMP

Website statis/native. Tidak ada proses build atau package yang wajib dipasang untuk deploy.

## Struktur

- `index.html`: halaman utama (Beranda, Rank, Join, Tim, News, Aturan) - SPA via path routing (/beranda, /rank, ...)
- `news-share.html`: halaman share link news (OG meta untuk WhatsApp/FB)
- `css/styles.css`: styling desktop/mobile
- `js/firebase-config.js`: config Firebase + daftar email admin (edit ini)
- `js/data.js`: data konten (rank, tim, aturan, FAQ, link, copy)
- `js/app.js`: UI, efek, render halaman, router
- `js/news.js`: Firebase auth/news/komentar/voting + aksi hapus admin
- `DEPLOY.md`: tutorial deploy & update
- `wrangler.jsonc`: konfigurasi deploy Cloudflare Workers (static assets + SPA fallback)
- `netlify.toml`: SPA fallback untuk hosting Netlify
- `404.html`: fallback path routing untuk GitHub Pages
- `vercel.json`: fallback path routing untuk Vercel
- `firebase-firestore.rules`: aturan keamanan Firestore
- `firebase-storage.rules`: aturan keamanan Storage
- `assets/`: logo, favicon, badge, emblem, dan thumbnail OG

## Routing (link tanpa `#`)

Halaman memakai link bersih: `/beranda`, `/rank`, `/join`, `/tim`, `/news`, `/aturan`,
dan postingan `/news/POST_ID`. Link lama berbasis hash (`#beranda`, `#news/POST_ID`)
tetap diarahkan otomatis.

Karena ini SPA tanpa build, server harus mengembalikan `index.html` untuk semua path:

- Netlify: `netlify.toml` sudah disediakan (`/*` → `/index.html`, status 200).
- Vercel: `vercel.json` sudah disediakan.
- Cloudflare Workers: `wrangler.jsonc` memakai `not_found_handling: single-page-application`.
- GitHub Pages: `404.html` dipakai sebagai fallback (status 404, tapi halaman tetap tampil).
- Hosting lain (Nginx/Apache): arahkan semua path ke `index.html`.

Untuk testing lokal jangan buka `index.html` langsung lewat `file://` (path absolut
akan gagal). Jalankan static server dengan fallback SPA, misalnya:

```bash
npx serve -s .
```

## Firebase News

Ikuti [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

Fitur aktif:

- Feed News bergaya social post
- Format Berita, Pengumuman, Gambar, dan Poll
- Upload gambar admin dengan konversi otomatis ke WebP dan penyimpanan langsung dalam Firestore
- Poll dengan vote per akun Google
- Komentar dan reply untuk pengguna login
- Guest tetap dapat membaca
- Tombol Bagikan untuk link postingan `/news/POST_ID` (langsung menyorot postingan yang dibagikan dengan outline putih bercahaya)
- News dan admin diatur lewat Firestore Rules

## Deployment

Lihat [DEPLOY.md](DEPLOY.md) untuk tutorial lengkap (Cloudflare Workers, Netlify, Vercel, GitHub Pages, rollback).

Upload isi folder atau ZIP statis ke hosting apa pun. Jangan pakai `README.zip`/arsip lama yang isinya versi sebelum perubahan struktur.

## Link Thumbnail / Open Graph

Untuk pratinjau tautan WhatsApp, Facebook, Discord, dan platform lain:

- Gunakan gambar `1200x630` dengan rasio `1.91:1`.
- Prioritaskan JPEG untuk aset OG agar ukuran file kecil dan kompatibel. File utama saat ini adalah `assets/og-image.jpg`.
- Semua tag `og:image`, `og:image:secure_url`, `og:image:type`, dan `twitter:image` harus memakai URL absolut yang sama.
- Tambahkan parameter cache-busting yang berubah setiap pembaruan gambar, misalnya `?v=20261206h`.
- Pastikan hosting mengirim MIME yang benar: `image/jpeg` untuk file JPG dan `image/png` untuk file PNG.
- Setelah deploy, verifikasi halaman dan aset dengan status HTTP `200`, ukuran persis `1200x630`, serta ukuran file yang wajar.
- Jangan mengandalkan browser cache untuk validasi. Gunakan URL baru atau parameter versi baru saat menguji WhatsApp.
- Jangan mengubah hanya file gambar lokal: upload file yang diperbarui ke hosting lalu unggah ulang HTML agar metadata live ikut diperbarui.

Contoh metadata:

```html
<meta property="og:image" content="https://zephyra.ofcwebs.my.id/assets/og-image.jpg?v=20261206h">
<meta property="og:image:secure_url" content="https://zephyra.ofcwebs.my.id/assets/og-image.jpg?v=20261206h">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://zephyra.ofcwebs.my.id/assets/og-image.jpg?v=20261206h">
```