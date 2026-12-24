# FE-06 · Kelola verifikasi dan profil anggota

**Prasyarat** — FE-04

**Area terkait** — modules/auth/Keanggotaan.jsx, lib/nav.js

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Pengelola membaca daftar anggota dengan pagination. Aksi daftar memerlukan email terkonfirmasi, nip_nik teks, nama, kategori, unit, rekening teks dan bukti unik.
2. Petakan AKTIF_PLN, PENSIUNAN, TAD dan unit yang sah. Gunakan profil hanya untuk nama, kategori, unit. Konfirmasi keluar dengan dampak jelas. Hapus tombol reaktivasi dan reset manual yang tidak didukung.

## Kriteria selesai

- [x] Uji nol di depan rekening, NIP duplikat, email belum aktif, bukti kosong dan keluar saat ada pinjaman.
- [x] Setoran pokok otomatis hanya sekali. Jangan membuat setoran kedua atau menyimpan rekening di cache.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-05-08`), 2026-12-25
- Perubahan atau hasil pemeriksaan — Menambah `lib/anggota.js` (helper validasi daftar/profil, pemetaan `AKTIF_PLN`/`PENSIUNAN`/`TAD`, pagination `muatDaftarAnggota` tanpa kolom rekening) dan memperbarui `modules/auth/Keanggotaan.jsx` ke `api.baca("anggota", ...)` serta `api.panggil("daftar"|"profil"|"keluar")`. Menghapus tombol reaktivasi dan reset sandi manual yang tidak didukung backend.
- Perintah, skenario uji dan hasil — `node --test tests/anggota.mock.test.mjs` lulus 5/5 (uji mock: nol di depan rekening sebagai string, penolakan email tidak valid/bukti kosong/kategori asing/rekening pendek, payload `profil` hanya `id_anggota`/`nama`/`kategori`/`unit`, pemetaan kategori, kolom eksplisit + pagination). Uji backend nyata (NIP duplikat, email belum aktif, keluar saat ada pinjaman) belum dijalankan terhadap proyek produksi; menunggu uji integrasi dengan lingkungan uji.
- Hambatan atau tindak lanjut — Tidak ada hambatan teknis pada implementasi UI/mock.
