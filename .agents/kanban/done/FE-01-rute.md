# FE-01 · Verifikasi rute dan ekspor statis

**Prasyarat** — Tidak ada

**Area terkait** — app/[role]/[tab]/page.jsx, lib/nav.js, components/Shell.jsx, modules/**, next.config.js

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Cocokkan SCREENS di RoleTabClient.jsx dengan NAV dan generateStaticParams. Gunakan -LiteralPath di PowerShell untuk direktori bertanda kurung siku.
2. Periksa 22 kombinasi tab, Approval stage 0/1/2 dan redirect. Catat kondisi awal. Perbaiki hanya jika ada kegagalan rute yang terbukti. Pertahankan perubahan lokal pengguna.

## Kriteria selesai

- [x] Build menghasilkan out untuk 5 tab anggota, 7 pengelola, 5 pengurus dan 5 pengawas.
- [x] Buka langsung dan refresh /NOMENA/pengelola/analisis/ serta /NOMENA/anggota/beranda/. Tidak ada impor hilang atau awalan ganda.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Pemilik repo: syahdan-itt, 2026-12-24
- Perubahan atau hasil pemeriksaan — Tidak ada perubahan kode. `SCREENS` di `app/[role]/[tab]/RoleTabClient.jsx` identik dengan `NAV` di `lib/nav.js`, dan `generateStaticParams` di `app/[role]/[tab]/page.jsx` diturunkan langsung dari `Object.entries(NAV)`; total 22 kombinasi tab (5+7+5+5). Approval terverifikasi per tahap: `pengelola/analisis` → `<Approval stage={0}/>`, `pengurus/persetujuan` → `stage={1}`, `pengawas/validasi` → `stage={2}`.
- Perintah, skenario uji dan hasil —
  - `npm run build` → lulus. 27 halaman statis: `/`, `/_not-found`, 22 `/[role]/[tab]` (SSG), `/daftar`, `/staf`. `next.config.js` memakai `output: 'export'`, `basePath: '/NOMENA'`, `trailingSlash: true`, `images.unoptimized: true`.
  - Isi `out/`: `anggota` = 5, `pengelola` = 7, `pengurus` = 5, `pengawas` = 5 (sesuai `NAV`). Top-level: `404, anggota, daftar, pengawas, pengelola, pengurus, staf, _next, _not-found`.
  - Buka langsung / refresh: `out\pengelola\analisis\index.html`, `out\anggota\beranda\index.html`, `out\pengurus\persetujuan\index.html`, `out\pengawas\validasi\index.html`, `out\index.html`, `out\staf\index.html`, `out\daftar\index.html` semuanya ada (`Test-Path -LiteralPath` → True). Karena `trailingSlash` tiap rute punya `index.html` sendiri, sehingga refresh tidak 404.
  - Awalan ganda: `out\NOMENA` tidak ada; aset direferensikan sebagai `/NOMENA/_next/...`; manifest direferensikan `/NOMENA/manifest.json` dan `out\manifest.json` tersedia; `out\sw.js` tersedia.
  - `git diff --check` → bersih (FE-01 tidak mengubah kode).
  - Pemeriksaan papan yang relevan: build dijalankan dari root repo; `basePath`/trailing slash/manifest/PWA dipertahankan; perubahan lokal pengguna tidak diusik.
- Hambatan atau tindak lanjut — Uji tab fisik 360×800 dan guard sesi nyata menunggu FE-04 (pada tahap ini belum ada sesi Supabase sehingga otorisasi masih berbasis store demo). Kendala lingkungan: peringatan deprecation React 18 pada Next.js 16 (di luar rentang kartu). Tidak ada kegagalan rute yang terbukti, sehingga tidak ada perbaikan kode.
