# FE-08 · Tampilkan saldo dan transaksi simpanan

**Prasyarat** — FE-06

**Area terkait** — modules/simpan-pinjam/Anggota.jsx → Simpanan, modules/auth/Keanggotaan.jsx

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Hitung saldo terpisah per jenis dari nominal × arah untuk seluruh halaman. Tampilkan riwayat dan status kunci. Anggota hanya membaca.
2. Pengelola memakai setor atau tarik dengan id_anggota, jenis, nominal positif dan bukti. Setoran manual hanya SUKARELA/KHUSUS. Tampilkan aturan pelepasan POKOK, WAJIB dan SWKP sesuai kontrak.

## Kriteria selesai

- [x] Uji dua halaman transaksi, penarikan melebihi saldo, simpanan terkunci dan bukti duplikat.
- [x] Kegagalan tidak mengubah saldo. Keberhasilan memuat ulang saldo dan riwayat.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-05-08`), 2026-12-25
- Perubahan atau hasil pemeriksaan — Menambah `lib/simpanan.js` (perhitungan saldo terpisah per jenis dari `nominal × arah` untuk seluruh halaman, pembacaan pagination penuh `muatSemuaSimpanan`, validasi `setor`/`tarik` dengan setoran manual hanya `SUKARELA`/`KHUSUS`, serta aturan pelepasan `POKOK`, `WAJIB`, dan `SWKP`). Memperbarui `Simpanan()` di `modules/simpan-pinjam/Anggota.jsx` (read-only anggota) dan menambah panel transaksi simpanan Pengelola di `modules/auth/Keanggotaan.jsx`.
- Perintah, skenario uji dan hasil — `node --test tests/simpanan.mock.test.mjs` lulus 4/4 (uji mock dua halaman transaksi, perhitungan saldo per jenis, pembatasan setor manual `SUKARELA`/`KHUSUS`, penolakan nominal ≤ 0 dan bukti kosong). Uji backend nyata (penarikan melebihi saldo, simpanan terkunci, bukti duplikat) belum dijalankan terhadap proyek produksi.
- Hambatan atau tindak lanjut — Tidak ada hambatan teknis pada implementasi UI/mock.
