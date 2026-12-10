# Deploy & Update — Zephyra SMP

> ⚠️ **WAJIB DIBACA SEBELUM DEPLOY**
> **Commit / push ke GitHub BUKAN deploy.** Situs ini **tidak** memakai GitHub Pages
> dan **tidak** memakai Cloudflare Pages. Hosting-nya **Cloudflare Workers (static assets)**,
> jadi perubahan hanya tayang setelah `npx wrangler deploy` dijalankan.
> Urutannya selalu: **commit → push → `npx wrangler deploy` → verifikasi live.**

## 0. Fakta hosting (jangan salah lagi)

| Item | Nilai benar |
|---|---|
| Hosting | Cloudflare Workers (static assets), **bukan** GitHub Pages / Cloudflare Pages |
| Nama Worker | `alif-mcpe-webs` |
| Account ID | `f9c700ecabb70e45508b2fa8e007b590` |
| Domain produksi | **https://zephyraa.ofcwebs.my.id** (dobel "a" — `zephyraa`) |
| URL workers.dev | https://alif-mcpe-webs.abangakuntiktik.workers.dev |
| Repo GitHub | https://github.com/alifsmkn1kawali/mcpe-webs (branch `main`) |
| Pengaturan situs | Dokumen Firestore `news/site-settings` (disembunyikan dari daftar news) |

**Catatan lama yang sudah TIDAK berlaku:**
- Worker `solitary-night-72a2` → sekarang `alif-mcpe-webs`.
- Domain `zephyra.ofcwebs.my.id` → sekarang **`zephyraa.ofcwebs.my.id`**.
- Cloudflare Pages: tidak ada project Pages di akun ini (API mengembalikan 0 project).
- DEPLOY.md versi lama tidak menyebut bahwa commit tidak memicu deploy — itu penyebab
  perubahan "sudah di-commit tapi live tidak berubah".

## 1. Alur wajib setiap perubahan

1. Edit file yang dibutuhkan.
2. Path asset harus **absolut** (`/assets/...`, `/js/...`), bukan relatif — deep link `/news/...` akan rusak.
3. Naikkan cache-busting `?v=...` di `index.html` (dan `404.html` / `news-share.html` bila memakai CSS/JS yang sama).
4. Cek syntax JS:
   ```bash
   node --check js/data.js
   node --check js/app.js
   node --check js/news.js
   ```
5. Tes lokal dengan static server SPA (bukan `file://`):
   ```bash
   npx serve -s .
   ```
   Buka `http://localhost:3000/beranda`, cek console browser.
6. Commit lalu **push**:
   ```bash
   git add -A
   git commit -m "deskripsi perubahan"
   git push origin main
   ```
7. **Deploy (langkah yang sering terlupa):**
   ```bash
   npx wrangler deploy --message "deskripsi perubahan"
   ```
8. Verifikasi live (lihat bagian 3). Jangan bilang "selesai" sebelum langkah ini lolos.

## 2. Perintah deploy, rollback, dan cek akun

```bash
# cek akun wrangler
npx wrangler whoami

# deploy
npx wrangler deploy --message "deskripsi perubahan"

# rollback (dari Cloudflare Dashboard → Worker → Deployments, atau CLI)
npx wrangler rollback <version-id>

# daftar deployment
npx wrangler deployments list --name alif-mcpe-webs
```

Setelah deploy, pastikan output berisi `Uploaded alif-mcpe-webs` dan `Current Version ID: ...`.

## 3. Verifikasi live (wajib)

PowerShell:

```powershell
$r = Invoke-WebRequest -Uri "https://zephyraa.ofcwebs.my.id/beranda" -UseBasicParsing
$r.StatusCode
($r.Content -match 'styles.css\?v=VERSI_BARU')
```

Atau cek file JS-nya langsung:

```powershell
Invoke-WebRequest -Uri "https://zephyraa.ofcwebs.my.id/js/app.js?v=VERSI_BARU" -UseBasicParsing |
  Select-Object -ExpandProperty Content | Select-String "teks-yang-diubah"
```

Jika live masih lama: hard refresh (Ctrl+F5), pastikan `?v=` sudah naik, dan pastikan deploy benar-benar jalan.

## 4. Error umum & solusinya

| Gejala | Penyebab | Solusi |
|---|---|---|
| Commit sudah, live tidak berubah | Belum `wrangler deploy` | Jalankan deploy lalu verifikasi |
| Halaman live 404 / domain tidak resolve | Salah ketik domain | Pakai **`zephyraa.ofcwebs.my.id`** (dobel "a") |
| `The package "@cloudflare/workerd-windows-64" could not be found` | Binary workerd Windows hilang dari instalasi global wrangler | Pasang paket yang sesuai versi workerd, mis. `npm i -g @cloudflare/workerd-windows-64@1.20261207.1`, atau salin dari cache npx |
| Simpan pengaturan situs gagal `permission denied` | Firestore Rules belum di-publish / email admin tidak cocok | Publish `firebase-firestore.rules` di Firebase Console → Firestore → Rules |
| Perubahan CSS/JS tidak terlihat | Cache browser | Naikkan `?v=` dan hard refresh |

## 5. Struktur file penting

| File | Fungsi |
|---|---|
| `wrangler.jsonc` | Konfigurasi deploy Cloudflare Workers (static assets + SPA fallback) |
| `.assetsignore` | File yang tidak ikut di-upload (docs, zip, config, rules) |
| `netlify.toml` / `vercel.json` | Fallback SPA untuk hosting Netlify/Vercel (bukan hosting utama) |
| `404.html` | Fallback path routing |
| `js/firebase-config.js` | Config Firebase + daftar email admin |
| `js/data.js` | Konten statis, alamat server, render UI, baca pengaturan situs |
| `js/app.js` | UI, efek, router, menu profil navbar |
| `js/news.js` | Firebase auth/news/komentar/voting + admin panel + simpan pengaturan situs |
| `firebase-firestore.rules` | Aturan Firestore (wajib di-publish manual) |

## 6. Admin panel & pengaturan situs

- Tombol profil di navbar → menu **Login / Admin panel / Logout** (khusus admin).
- Tab **Pengaturan Situs** bisa mengubah IP, port Java/Bedrock, versi, status website
  (Online/Offline), dan pesan maintenance.
- Data disimpan di dokumen Firestore **`news/site-settings`** (bukan collection `settings`),
  lalu dibaca publik lewat REST API dan diterapkan tanpa reload.
- Dokumen ini **tidak** muncul di daftar news karena difilter berdasarkan ID.
- Email admin harus ada di **dua tempat**: `js/firebase-config.js` dan
  `firebase-firestore.rules`, lalu rules di-publish. Saat ini:
  `hamdandz100@gmail.com`, `putraadi980k@gmail.com`.

## 7. Hal penting lain

- **Jangan** buka `index.html` lewat `file://` — path absolut akan gagal. Pakai static server.
- **Jangan** pakai `README.zip` / `zephyra-deploy.zip` lama; isinya bisa ketinggalan.
- Routing memakai path bersih (`/beranda`, `/rank`, `/news/POST_ID`); link hash lama tetap diarahkan otomatis.
- Thumbnail OG: `assets/og-image.jpg`. Kalau diganti, update `?v=` di `index.html`, `404.html`, `news-share.html`.
- Firebase config harus berisi API key asli, bukan placeholder.
- Folder `docs/` dan file zip tidak ikut ter-deploy (lihat `.assetsignore`).
