# FE-06 · Kelola verifikasi dan profil anggota

**Prasyarat** — FE-04

**Area terkait** — modules/auth/Keanggotaan.jsx, lib/nav.js

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Pengelola membaca daftar anggota dengan pagination. Aksi daftar memerlukan email terkonfirmasi, nip_nik teks, nama, kategori, unit, rekening teks dan bukti unik.
2. Petakan AKTIF_PLN, PENSIUNAN, TAD dan unit yang sah. Gunakan profil hanya untuk nama, kategori, unit. Konfirmasi keluar dengan dampak jelas. Hapus tombol reaktivasi dan reset manual yang tidak didukung.

## Kriteria selesai

- [ ] Uji nol di depan rekening, NIP duplikat, email belum aktif, bukti kosong dan keluar saat ada pinjaman.
- [ ] Setoran pokok otomatis hanya sekali. Jangan membuat setoran kedua atau menyimpan rekening di cache.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-05-08`), 2026-12-25
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
