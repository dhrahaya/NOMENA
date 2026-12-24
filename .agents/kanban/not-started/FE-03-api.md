# FE-03 · Buat lapisan baca dan pemanggilan Edge

**Prasyarat** — FE-02

**Area terkait** — lib/, supabase/README.md, supabase/functions/nomena/index.js

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Sediakan fungsi JSON untuk invoke("nomena") dengan body {aksi,...payload}, jalur FormData dan unduhan. Baca error dari context tanpa mengekspos isi sensitif.
2. Gunakan select kolom eksplisit dan urutan stabil dengan range inklusif. Pisahkan hasil kosong, gagal, loading serta batal. Jangan retry otomatis transaksi.

## Kriteria selesai

- [ ] Uji respons 400, 401, 403, 409, 503 dan offline menggunakan mock. Pastikan error tidak berubah menjadi sukses.
- [ ] Uji CSV sebagai teks, XLSX/PDF sebagai berkas, dan dua halaman data tanpa duplikasi.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal —
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
