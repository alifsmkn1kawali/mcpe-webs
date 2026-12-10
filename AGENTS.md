# AGENTS.md — Aturan untuk sesi/AI berikutnya

Baca ini sebelum mengubah atau men-deploy website. Detail lengkap ada di `DEPLOY.md`.

## Jangan ulangi kesalahan ini

1. **Commit/push ke GitHub BUKAN deploy.**
   Hosting memakai **Cloudflare Workers**, bukan GitHub Pages dan bukan Cloudflare Pages.
   Perubahan hanya tayang setelah:
   ```bash
   git push origin main
   npx wrangler deploy --message "deskripsi perubahan"
   ```
2. **Selalu verifikasi live setelah deploy**, jangan langsung bilang selesai:
   ```powershell
   Invoke-WebRequest -Uri "https://zephyraa.ofcwebs.my.id/beranda" -UseBasicParsing
   ```
   Cek `?v=` terbaru dan teks/perubahan yang dimaksud benar-benar ada.
3. **Nama worker & domain yang benar:**
   - Worker: `alif-mcpe-webs`
   - Domain: `https://zephyraa.ofcwebs.my.id` (dobel "a")
   - Jangan pakai referensi lama: worker `solitary-night-72a2` atau domain `zephyra.ofcwebs.my.id`.
4. **Naikkan cache-busting `?v=...`** di `index.html` (dan file terkait) setiap mengubah CSS/JS.
5. **Pengaturan situs** admin disimpan di dokumen Firestore **`news/site-settings`**
   (sengaja bukan collection `settings`) dan dibaca publik via REST.
   Simpan pengaturan butuh Firestore Rules yang sudah di-publish dan email admin yang cocok
   di `js/firebase-config.js` + `firebase-firestore.rules`.
6. **Jangan** mengandalkan `README.zip` / `zephyra-deploy.zip` lama.
7. Jika wrangler error `@cloudflare/workerd-windows-64 could not be found`,
   pasang paket platform sesuai versi workerd (lihat `DEPLOY.md` bagian error umum).

## Checklist minimum

```bash
node --check js/data.js
node --check js/app.js
node --check js/news.js
git add -A
git commit -m "deskripsi"
git push origin main
npx wrangler deploy --message "deskripsi"
```
