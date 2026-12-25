# FE-13 · Impor dan koreksi mutasi bank

**Prasyarat** — FE-12

**Area terkait** — modules/rekonsiliasi/Rekon.jsx → Mutasi

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Kirim FormData field file tanpa mengatur Content-Type sendiri. CSV UTF-8 koma atau XLSX satu sheet, maksimal 2 MB dan 1.000 baris. Tampilkan contoh header dari README backend.
2. Tampilkan COCOK, ANOMALI_SELISIH, BELUM_TERIDENTIFIKASI. Baca mutasi_bank untuk detail. Koreksi hanya anomali via impor dengan id_mutasi, alasan dan rows satu identitas beserta periode.

## Kriteria selesai

- [ ] Uji berkas rusak, duplikat, nilai selisih, identitas tidak ditemukan dan batch berhasil. Kegagalan tidak menampilkan sukses parsial.
- [ ] Tidak ada koreksi transaksi COCOK atau pengeditan nominal asli.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-09-13`), 2026-12-25
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
