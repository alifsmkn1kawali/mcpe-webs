# Rencana Rombak UI/UX Mobile — Zephyra SMP

Status: **Fase A (struktur), B (performa), dan C (poles per halaman) selesai.**
Baseline aman: commit `2501c7d` di branch `main` (snapshot sebelum rombak).
Pekerjaan mobile dilakukan di branch `rombak-mobile`.

Tujuan: tampilan HP terasa seperti aplikasi (app bar minimal + tab bar bawah),
bukan website yang navbar-nya di atas, dan terasa lebih cepat/responsif.
Desktop (>= 900px) **tidak berubah**.

---

## 1. Kondisi mobile sekarang (hasil audit)

| # | Bagian | Lokasi | Masalah |
|---|--------|--------|---------|
| 1 | Header dock lengket di atas | `index.html:36-45`, `css/styles.css:298-312` | Memakan ~120px tinggi + ticker. Isinya logo, tombol salin IP, tombol suara, dan 6 menu sekaligus. Bukan pola aplikasi. |
| 2 | `.menu` 6 item di dalam header | `css/styles.css:307-312` | Di HP ikon + label berjejer penuh; tetap terasa "menu website". |
| 3 | Ticker pengumuman | `index.html:46`, `css/styles.css:34-36` | Marquee animasi terus-menerus, ikut menempel di area atas. |
| 4 | Splash gate | `index.html:33`, `app.js:169` | Menutup layar sampai 8 detik / sampai diklik. Logo di dalamnya baru diisi JS (`data.js:77`) jadi sempat kosong. |
| 5 | Footer padding | `css/styles.css:242` | Sudah menyiapkan `--tabh` (64px) → fondasi tab bar bawah sudah ada, tinggal dipakai. |
| 6 | Posisi toast | `css/styles.css:244-246` | Sudah mengikuti `--tabh`; perlu dicek ulang setelah tab bar fixed. |
| 7 | Modal komentar & admin | `css/styles.css:203,206` | Sudah bottom-sheet di HP — pola ini mau dipakai juga untuk sheet "Lainnya". |
| 8 | Firebase SDK di semua halaman | `index.html:147-150` | ±503 KB source (app 31 + auth 136 + firestore 336 KB) dimuat di Beranda/Rank/Join/Tim/Aturan yang tidak memakainya. Ini beban terbesar. |
| 9 | Partikel & efek | `app.js:92-136, 147-160, 171-174` | 3 layer full-screen (canvas `#fx`, `#tapfx`, `.sky`) + partikel tiap scroll/touch, rAF 60fps. Sumber utama jank saat scroll di HP. |
| 10 | Blur header | `css/styles.css:299` | `backdrop-filter: blur(14px)` di elemen sticky = mahal saat scroll di HP. |
| 11 | Logo WebP 190 KB | `assets/zephyra-logo.webp` | Ditampilkan maksimal 164px di HP tapi file 190 KB. Bisa turun drastis. |
| 12 | Font | `index.html:27-29` | 2 family, 7 varian weight, render-blocking. |
| 13 | Audio synth warm-up | `app.js:84` | Setelah interaksi pertama, 40+ suara dirender di main thread (setTimeout 90ms) → tersendat. |
| 14 | `index.html` = `404.html` | keduanya 14.353 byte identik | Setiap perubahan HTML harus disalin manual ke 404, rawan lupa. |
| 15 | Animasi halaman | `css/styles.css:38` | Fade-up 0.35s; belum ada arah transisi ala aplikasi. |
| 16 | Anchor/scroll offset | `css/styles.css:247,314` | `scroll-margin-top` masih dihitung dari header atas; harus dihitung ulang. |

### Catatan yang sudah bagus (dipertahankan)
- Router sudah path-based + `pushState` tanpa reload (`app.js:178-231`) → tab bar bawah akan terasa instan.
- `.menu` di-generate dari satu sumber data `MENU` (`data.js:72-73`) → mudah diubah jadi 5 tab.
- Rank sudah pakai tab horizontal + scroll-snap (`css/styles.css:117-124`).
- Semua script `defer`, ada `prefers-reduced-motion`, `:focus-visible`, target sentuh >= 44px.
- Sudah ada save preferensi suara + vibrate halus.

---

## 2. Rancangan mobile baru (<= 899px)

```
┌──────────────────────────────────────┐
│ [logo]   ● Online · 12/50      [👤] │  app bar 52px
├──────────────────────────────────────┤   auto-hide saat scroll ↓,
│  ticker / info strip (opsional)       │   muncul lagi saat scroll ↑
│                                      │
│                                      │
│            KONTEN                     │
│         (full width, app feel)        │
│                                      │
│                                      │
├──────────────────────────────────────┤
│  🏠      ⚔      🚪      📰      ⋯    │  tab bar 64px + safe-area
│Beranda  Rank   Join    News   Lainnya│  selalu terlihat
└──────────────────────────────────────┘
```

### App bar atas (bukan navbar)
- Kiri: logo kecil (tap = ke Beranda).
- Tengah: chip status server (`● Online · 12/50`), tap = scroll ke kartu server di Beranda.
- Kanan: avatar/Login (kalau sudah login) atau tombol suara.
- Auto-hide saat scroll ke bawah, muncul saat scroll ke atas (logic lama `app.js:233-234` dipakai ulang, tapi untuk app bar saja).
- Tanpa `backdrop-filter` blur; pakai panel solid transparan.

### Tab bar bawah
- 5 tab: **Beranda, Rank, Join, News, Lainnya**.
- Tab aktif: ikon cyan + garis penanda atas + label tebal (gaya pixel, bukan iOS generik).
- Tap tab yang sedang aktif = scroll ke atas.
- Aman dari home indicator (`env(safe-area-inset-bottom)`).
- Sheet **Lainnya** (bottom sheet, pola sama seperti modal komentar): Tim, Aturan, Salin IP Java/Bedrock, Suara ON/OFF, Grup & Saluran WhatsApp, Discord/TikTok/YouTube, Admin panel (kalau admin).
- Alternatif: 6 tab langsung tanpa sheet (lebih simpel, tapi lebih sempit dan kurang "app").

### Detail lain yang diubah
- Halaman: transisi slide halus 150-180ms sesuai arah tab (bukan fade-up), hormati `prefers-reduced-motion`.
- Ticker: dipindah jadi strip tipis di bawah app bar **atau** di atas tab bar; tidak ikut menempel saat scroll.
- Splash gate: tampil sekali per sesi, atau dilewati untuk kunjungan ulang; auto-dismiss cepat.
- Footer: tetap ada di bawah konten (bukan di dalam tab), padding bawah = tinggi tab bar + safe-area.
- Tombol "Salin IP" utama tetap kartu server di Beranda (alur terpenting), plus akses cepat di sheet Lainnya.
- `scroll-margin-top` disesuaikan ke tinggi app bar baru.

---

## 3. Rencana performa (urut dampak)

| Prioritas | Perubahan | Perkiraan dampak | Risiko |
|-----------|-----------|------------------|--------|
| P0 | Lazy-load Firebase + `news.js` hanya saat halaman News dibuka | ~500 KB & 3 request hilang dari first load | Sedang — `loadNews()` perlu stub/dynamic import, admin panel tetap jalan |
| P0 | Kurangi/hentikan efek partikel di HP (coarse pointer / saveData), cap DPR 1.5 | Scroll jauh lebih mulus | Rendah |
| P1 | Hapus blur sticky header di mobile | Frame drop saat scroll turun | Rendah |
| P1 | Kompres logo ke ukuran tampil (WebP/AVIF responsive) | 190 KB → ±30-40 KB | Rendah |
| P1 | Gate: sekali per sesi, auto-dismiss ±1s setelah siap | Terasa langsung masuk | Rendah |
| P2 | `content-visibility:auto` untuk section bawah fold | Paint awal lebih cepat | Rendah |
| P2 | Tunda audio warm-up (idle / setelah tab bar tampil) | Tidak tersendat di tap pertama | Rendah |
| P2 | Kurangi varian font (mis. 400/700/800 saja) | Hemat request font | Rendah |
| P3 | rAF-throttle semua scroll handler jadi satu | Kurangi kerja per frame | Rendah |

### Hasil Fase B (sudah dikerjakan)

- Firebase + `news.js` dimuat hanya saat halaman News dibuka. Halaman lain hanya memuat `data.js` + `app.js`; dicek di network: 0 request `gstatic`/Firebase dari Beranda.
- Gate hanya muncul sekali per sesi (flag `sessionStorage`), auto-dismiss 1,5 detik, tombol masuk muncul 0,65 detik. Tidak ada lagi tunggu 8 detik.
- Efek HP diringankan: partikel tap ±9 (dari 18), ring kedua dihapus di HP, ledakan logo 2 gelombang, blok scroll lebih jarang, DPR canvas dibatasi 1,5, bintang jatuh 6,5 detik.
- Blur `backdrop-filter` pada dock dihapus khusus < 900px (latar solid, tampilan sama).
- Logo: WebP 560px ±106 KB (dari 190 KB), alpha aman. AVIF sempat dicoba tapi encoder ffmpeg membuang channel transparansi (latar jadi hitam), jadi dibatalkan.
- Audio warm-up dipindah ke `requestIdleCallback` dan hanya 8 suara pertama; sisanya dibuat saat dipakai.
- Versi aset dinaikkan (mis. `?v=20261209b`) agar cache lama tidak dipakai.

### Hasil Fase C (poles per halaman)

Diaudit di 360, 390, dan 430 px, semua halaman: Beranda, Rank, Join, Tim, News, Aturan, sheet, modal admin, dan modal komentar. Tidak ada overflow horizontal di ketiga lebar.

- Target sentuh dinaikkan ke minimal 44px: segmented Java/Bedrock, tombol Login/Admin, aksi Komentar/Bagikan, pilihan jenis postingan, input komentar, dan link di footer.
- Footer 360px: IP Bedrock dan Port tidak lagi berdesakan; di bawah 390px keduanya ditumpuk satu kolom supaya alamat tetap satu baris.
- Judul post News di HP memakai ukuran 1.18rem (sebelumnya ada typo selector `.social-post-body` yang membuat aturan mobile tidak pernah aktif).
- Modal admin dan modal komentar diuji di 390px/360px: jenis postingan 2x2, tombol publikasi terlihat, input komentar 44px.
- Rank tetap memakai strip tab yang bisa digeser ke samping (memang disengaja).

Target terukur: skor Lighthouse mobile Performance naik, dan tidak ada long task > 50ms saat scroll. Baseline akan diambil dulu sebelum perubahan.

---

## 4. File yang akan disentuh

- `index.html` — struktur header/app bar, tab bar, sheet Lainnya, urutan script.
- `404.html` — sinkron (atau dibuat redirect ke index agar tidak dobel).
- `css/styles.css` — blok mobile baru; blok desktop `@media(min-width:900px)` tidak diubah.
- `js/data.js` — definisi `MENU` untuk 5 tab + isi sheet.
- `js/app.js` — auto-hide app bar, transisi halaman, efek partikel mobile, lazy Firebase.
- `js/news.js` — dipastikan tetap jalan saat dimuat terlambat.

---

## 4b. Catatan teknis implementasi

- Tab bar bawah **harus** jadi elemen saudara `header`, bukan di dalam `.dock`. `.dock` punya
  `backdrop-filter` + `transform`, dan keduanya membuat containing block baru sehingga
  `position:fixed` di dalamnya akan salah posisi.
- Agar tidak duplikat logika router, tab bar memakai class `nav` juga
  (`.tabbar.nav`). `app.js:196` sudah melakukan `$$('.nav a')` dan menandai `aria-current`,
  jadi tab bar dan menu desktop otomatis sinkron. Salah satu disembunyikan dengan
  `display:none` sesuai breakpoint supaya tidak dobel di tab order / screen reader.
- Tinggi final: app bar 52px, tab bar 64px + `safe-area-inset-bottom`.
  Variabel `--tabh` dan `--navh` di `css/styles.css:3` sudah tersedia, tinggal dirapikan.
- Sheet "Lainnya" memakai ulang pola `dialog` + `::backdrop` seperti
  `.comment-modal` / `.admin-modal` (sudah bottom-sheet di HP).

## 5. Keputusan (sudah disepakati)

1. **Tab bar**: 5 tab + sheet "Lainnya" → Beranda, Rank, Join, News, Lainnya.
2. **App bar atas**: minimal (logo + chip status server + avatar/suara), auto-hide saat scroll.
3. **Tablet 600-899px**: ikut tampilan mobile (< 900px = app bar + tab bawah).
4. **Gaya visual**: **tidak mengubah style.** Warna, border, bayangan slab, font, dan ikon
   yang sekarang dipakai tetap sama. Perubahan hanya posisi/struktur/ukuran sentuh,
   bukan wajah visual. Tidak ada rounded card baru, tidak ada ganti palet.
5. **Swipe antar tab**: fase 2, setelah struktur & performa stabil.

### Default yang saya ambil (bisa dikoreksi nanti)
- Ticker pengumuman: pindah jadi strip tipis tepat di bawah app bar, tidak ikut menempel saat scroll.
- Splash gate: tampil sekali per sesi, auto-dismiss ±1 detik setelah halaman siap, tetap bisa diketuk untuk lewati.
- Ikon tab bar: memakai `MONO` yang sudah ada (`data.js:70`), ukuran 22px, label `Pixelify Sans` seperti menu sekarang.
- Tab aktif: gaya `.act` yang sudah ada (cyan + penanda), tidak membuat gaya baru.

## 6. Urutan kerja usulan

1. Baseline + branch (selesai).
2. Kerangka mobile: app bar, tab bar, sheet, padding/safe-area, transisi.
3. Perbaikan performa P0-P1.
4. Rapikan halaman per halaman di viewport 360/390/430px.
5. Uji: scroll, buka/tutup sheet, salin IP, login news, admin panel, back/forward browser.
6. Commit per tahap supaya mudah dibalik.
