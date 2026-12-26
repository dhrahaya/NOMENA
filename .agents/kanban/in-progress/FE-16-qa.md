# FE-16 · Bersihkan sisa demo dan verifikasi integrasi

**Prasyarat** — FE-05, FE-08, FE-10, FE-11, FE-13, FE-15

**Area terkait** — lib/store.jsx, modules/, components/, public/sw.js, .github/workflows/deploy.yml

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Hapus akun, transaksi, localStorage dan angka contoh yang masih tersisa di jalur produksi. Pastikan cache PWA tidak menyimpan sesi, respons finansial atau unduhan.
2. Jalankan build dan periksa seluruh NAV, status loading/error, logout, refresh serta navigasi di 360×800. Catat hasil uji empat peran dan lintas akun dengan data sintetis.
3. Dokumentasikan kebutuhan konfigurasi GitHub Pages dan redirect Auth. Jangan melakukan push atau deploy.

## Kriteria selesai

- [ ] Uji alur konfirmasi → verifikasi → tarif → simulasi → keputusan → pencairan → ekspor → impor → laporan.
- [ ] Bedakan hasil mock dan end-to-end. Jika akun uji atau lingkungan aman belum tersedia, catat hambatan dan jangan tandai uji tersebut lulus.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal —
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
- Codex · 2026-12-26 · feat/kontributor-fe-14-16
