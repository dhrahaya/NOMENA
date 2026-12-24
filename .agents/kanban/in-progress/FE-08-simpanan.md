# FE-08 · Tampilkan saldo dan transaksi simpanan

**Prasyarat** — FE-06

**Area terkait** — modules/simpan-pinjam/Anggota.jsx → Simpanan, modules/auth/Keanggotaan.jsx

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Hitung saldo terpisah per jenis dari nominal × arah untuk seluruh halaman. Tampilkan riwayat dan status kunci. Anggota hanya membaca.
2. Pengelola memakai setor atau tarik dengan id_anggota, jenis, nominal positif dan bukti. Setoran manual hanya SUKARELA/KHUSUS. Tampilkan aturan pelepasan POKOK, WAJIB dan SWKP sesuai kontrak.

## Kriteria selesai

- [ ] Uji dua halaman transaksi, penarikan melebihi saldo, simpanan terkunci dan bukti duplikat.
- [ ] Kegagalan tidak mengubah saldo. Keberhasilan memuat ulang saldo dan riwayat.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-05-08`), 2026-12-25
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
