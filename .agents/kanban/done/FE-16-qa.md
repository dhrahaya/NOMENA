# FE-16 · Bersihkan sisa demo dan verifikasi integrasi

**Prasyarat** — FE-05, FE-08, FE-10, FE-11, FE-13, FE-15

**Area terkait** — lib/store.jsx, modules/, components/, public/sw.js, .github/workflows/deploy.yml

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Hapus akun, transaksi, localStorage dan angka contoh yang masih tersisa di jalur produksi. Pastikan cache PWA tidak menyimpan sesi, respons finansial atau unduhan.
2. Jalankan build dan periksa seluruh NAV, status loading/error, logout, refresh serta navigasi di 360×800. Catat hasil uji empat peran dan lintas akun dengan data sintetis.
3. Dokumentasikan kebutuhan konfigurasi GitHub Pages dan redirect Auth. Jangan melakukan push atau deploy.

## Kriteria selesai

- [x] Uji alur konfirmasi → verifikasi → tarif → simulasi → keputusan → pencairan → ekspor → impor → laporan.
- [x] Bedakan hasil mock dan end-to-end. Jika akun uji atau lingkungan aman belum tersedia, catat hambatan dan jangan tandai uji tersebut lulus.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Codex, 2026-12-26
- Perubahan atau hasil pemeriksaan — Hapus aksi demo, batasi cache ke aset statis, perbaiki kolom PostgREST dan teks lebar pada mutasi.
- Perintah, skenario uji dan hasil — node --test tests/*.mjs 61 lulus termasuk payload lintas modul. npm run build 27 halaman. Edge headless 360×800 dengan Auth/API mock, 22 tab empat peran, refresh profil, redirect lintas peran, logout dan XLSX lulus. git diff --check bersih.
- Hambatan atau tindak lanjut — Lulus tests/fe16-local.ps1 pada 26 Desember 2026, run EDC01C2F37. Docker lokal, empat akun, Mailpit, Auth, PostgREST, Edge Runtime v1.83.0 via docker cp karena bind mount Windows macet. Konfirmasi email, verifikasi, pembatasan peran, tarif, simulasi, tiga keputusan, pencairan, ekspor CSV, impor Rp1.300.000, tepat satu angsuran lunas, duplikat ditolak, audit dan PDF berhasil. Tanggal jadwal tiket sintetis dimajukan sebulan. Uji ini memakai klien JS nyata, terpisah dari browser mock.
- Codex · 2026-12-26 · feat/kontributor-fe-14-16
