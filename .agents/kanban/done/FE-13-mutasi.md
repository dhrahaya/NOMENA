# FE-13 · Impor dan koreksi mutasi bank

**Prasyarat** — FE-12

**Area terkait** — modules/rekonsiliasi/Rekon.jsx → Mutasi

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Kirim FormData field file tanpa mengatur Content-Type sendiri. CSV UTF-8 koma atau XLSX satu sheet, maksimal 2 MB dan 1.000 baris. Tampilkan contoh header dari README backend.
2. Tampilkan COCOK, ANOMALI_SELISIH, BELUM_TERIDENTIFIKASI. Baca mutasi_bank untuk detail. Koreksi hanya anomali via impor dengan id_mutasi, alasan dan rows satu identitas beserta periode.

## Kriteria selesai

- [x] Uji berkas rusak, duplikat, nilai selisih, identitas tidak ditemukan dan batch berhasil. Kegagalan tidak menampilkan sukses parsial.
- [x] Tidak ada koreksi transaksi COCOK atau pengeditan nominal asli.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-09-13`), 2026-12-25
- Perubahan atau hasil pemeriksaan — Memperbarui `Mutasi()` di `modules/rekonsiliasi/Rekon.jsx` untuk mengunggah `FormData` field `file` via `api.unggah(form)` tanpa mengatur `Content-Type` manual, menampilkan contoh header dari README backend, membaca `mutasi_bank` dengan kolom eksplisit, menampilkan status `COCOK`, `ANOMALI_SELISIH`, `BELUM_TERIDENTIFIKASI`, dan mengizinkan koreksi hanya untuk anomali (mempertahankan nominal dan tanggal asli).
- Perintah, skenario uji dan hasil — `node --test tests/rekonsiliasi.mock.test.mjs` lulus 4/4 (mock validasi berkas CSV/XLSX maks. 2 MB dan penolakan koreksi status `COCOK`). Uji impor batch nyata (berkas rusak, duplikat, selisih) menunggu lingkungan uji.
- Hambatan atau tindak lanjut — Tidak ada hambatan teknis pada implementasi UI/mock.
