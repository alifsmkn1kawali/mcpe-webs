# Deploy & Update — Zephyra SMP

Dokumen ini untuk sesi selanjutnya: cara mempublish perubahan web ke hosting.

## 1. Prasyarat

- Node.js terpasang (`node --version`).
- Akun Cloudflare (untuk deploy ke Workers — metode utama saat ini).
- Wrangler terautentikasi:
  ```bash
  npx wrangler whoami
  ```
  Harus menampilkan akun `Abangakuntiktik@gmail.com` / account ID `f9c700ecabb70e45508b2fa8e007b590`. Jika belum login:
  ```bash
  npx wrangler login
  ```

## 2. Struktur file penting

| File | Fungsi |
|---|---|
| `wrangler.jsonc` | Konfigurasi deploy Cloudflare Workers (static assets + SPA fallback) |
| `.assetsignore` | Daftar file yang **tidak** ikut di-upload (docs, zip, config, rules) |
| `netlify.toml` | Fallback SPA untuk hosting Netlify |
| `vercel.json` | Fallback SPA untuk hosting Vercel |
| `404.html` | Fallback path routing untuk GitHub Pages |
| `js/firebase-config.js` | Config Firebase + daftar email admin (edit ini untuk ubah admin) |
| `js/data.js` | Data konten (rank, tim, aturan, FAQ, link, copy) |
| `js/app.js` | UI, efek, render halaman, router |
| `js/news.js` | Firebase auth/news/komentar/voting + aksi hapus admin |

## 3. Deploy / Update ke Cloudflare Workers (utama)

Perintah utama:
```bash
npx wrangler deploy
```

Wrangler akan:
1. Membaca asset dari folder root (`directory: "./"` di `wrangler.jsonc`).
2. Memfilter file sesuai `.assetsignore`.
3. Upload file yang berubah.
4. Deploy versi baru ke Worker `solitary-night-72a2`.

URL hasil deploy:
- Worker: https://solitary-night-72a2.abangakuntiktik.workers.dev
- Domain produksi: https://zephyra.ofcwebs.my.id (custom domain terpasang otomatis)

**Opsional** — tambahkan pesan deploy (muncul di riwayat):
```bash
npx wrangler deploy --message "deskripsi perubahan"
```

**Rollback** (kalau ada masalah): buka Cloudflare Dashboard → Worker → Deployments → pilih versi lama → Rollback. Atau via CLI:
```bash
npx wrangler rollback <version-id>
```

## 4. Workflow update harian (checklist)

1. Edit file yang dibutuhkan (HTML/CSS/JS).
2. Pastikan path asset **absolut** (`/assets/...`, `/js/...`), bukan `./assets/...` (relatif akan rusak di deep link `/news/...`).
3. Tes lokal dengan static server SPA (bukan `file://`):
   ```bash
   npx serve -s .
   ```
   Lalu buka `http://localhost:3000/beranda`, cek console browser.
4. Cek syntax JS:
   ```bash
   node --check js/data.js
   node --check js/app.js
   node --check js/news.js
   ```
5. Update cache-busting `?v=...` di `index.html` / `news-share.html` / `404.html` kalau ubah CSS/JS (agar browser ambil versi baru).
6. Deploy:
   ```bash
   npx wrangler deploy
   ```
7. Verifikasi live:
   ```bash
   curl -s https://zephyra.ofcwebs.my.id/beranda | head -c 80
   ```

## 5. Deploy ke hosting lain

- **Netlify**: upload isi folder (atau drag-and-drop). `netlify.toml` menangani SPA fallback.
- **Vercel**: upload folder. `vercel.json` menangani rewrite.
- **GitHub Pages**: upload isi folder. `404.html` dipakai sebagai fallback (status 404, tapi halaman tetap tampil).
- **Hosting statis lain (Nginx/Apache)**: arahkan semua path ke `index.html`.

## 6. Hal penting

- **Jangan** buka `index.html` langsung lewat `file://` — path absolut akan gagal. Selalu pakai static server.
- **Jangan** pakai `index.zip` lama (arsip versi sebelum restrukturisasi) — isinya sudah ketinggalan.
- Routing memakai path bersih (`/beranda`, `/rank`, …, `/news/POST_ID`). Link lama berbasis hash (`#beranda`, `#news/POST_ID`) tetap diarahkan otomatis oleh `route()` di `js/app.js`.
- Thumbnail OG yang dipakai: `assets/og-image.jpg` (1200×630). Kalau diganti, update juga `?v=` di `index.html`, `404.html`, `news-share.html`.
- Firebase config (`js/firebase-config.js`) harus berisi API key asli, bukan placeholder `GANTI_API_KEY`.

## 7. Referensi cepat

```bash
# cek akun
npx wrangler whoami

# deploy
npx wrangler deploy

# rollback
npx wrangler rollback <version-id>

# list deployment
npx wrangler deployments list --name solitary-night-72a2
```
