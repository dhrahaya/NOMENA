# FE-07 · Hubungkan pengaturan PerSus

**Prasyarat** — FE-04

**Area terkait** — modules/analitik/Analitik.jsx → Tarif

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Baca aturan_jasa_persus per tenor dan versi aktif. Hanya Pengurus boleh mengirim tarif dengan nomor, tenor, swkp dan jasa bila diubah.
2. Tampilkan persen manusia dan konversi tepat satu kali ke pecahan. Tampilkan default jasa 10/12/16/24% untuk 12/24/36/48 bulan. Jangan menetapkan SWKP sendiri.

## Kriteria selesai

- [ ] Dengan mock, input 2% menghasilkan 0.02. Tolak SWKP kosong, nol atau ≥100%.
- [ ] Sesudah berhasil versi lama masih terbaca dan tarif aktif dimuat ulang.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-05-08`), 2026-12-25
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
