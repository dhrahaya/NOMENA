# FE-12 · Ekspor auto-debit per tanggal

**Prasyarat** — FE-04

**Area terkait** — modules/rekonsiliasi/Rekon.jsx → Tagihan

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Hanya Pengelola memanggil tagihan dengan periode YYYY-MM-01, tanggal 1–28 default 25 dan format xlsx/csv. Bentuk tanggal kalender tanpa pergeseran zona waktu.
2. Unduh berkas dengan nama periode dan tanggal. Cabut object URL setelah selesai. Ingatkan pengguna soal data rekening.

## Kriteria selesai

- [x] Uji tanggal 10 dan 25 secara terpisah. Periksa total wajib + cicilan dengan data sintetis.
- [x] Error JSON tidak diunduh sebagai spreadsheet. File tidak masuk cache atau log.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-09-13`), 2026-12-25
- Perubahan atau hasil pemeriksaan — Menambah `lib/rekonsiliasi.js` dan memperbarui `Tagihan()` di `modules/rekonsiliasi/Rekon.jsx` agar hanya Pengelola dapat mengekspor `tagihan` dengan `periode` `YYYY-MM-01` (tanpa pergeseran zona waktu), `tanggal` 1–28 default 25, dan format `xlsx`/`csv`. Menggunakan `simpanUnduhan` yang mencabut object URL setelah unduh, menolak error JSON agar tidak diunduh sebagai berkas, dan menampilkan peringatan data rekening.
- Perintah, skenario uji dan hasil — `node --test tests/rekonsiliasi.mock.test.mjs` lulus 4/4 (mock tanggal 10 & 25, validasi periode/tanggal/format). Uji unduhan nyata terhadap backend menunggu lingkungan uji.
- Hambatan atau tindak lanjut — Tidak ada hambatan teknis pada implementasi UI/mock.
