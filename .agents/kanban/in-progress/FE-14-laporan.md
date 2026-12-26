# FE-14 · Hubungkan kas, NPL dan laporan RAT

**Prasyarat** — FE-04

**Area terkait** — modules/analitik/Analitik.jsx → Kas, Npl, Laporan, components/ui.jsx → Bars

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Ketiga petugas dapat membaca dashboard. Gunakan mulai dan akhir ISO, selisih maksimal 366 hari, default triwulan. Petakan saldo_kas, simpanan, arus, npl_saat_ini.
2. Ganti grafik statis. Beri label bahwa NPL adalah posisi sekarang. Ekspor dengan format pdf/xlsx/csv. Muat ulang setelah perubahan relevan dan saat kembali ke tab.

## Kriteria selesai

- [ ] Uji arus kosong/null, kas negatif, filter tidak valid dan unduhan triwulan.
- [ ] Pengawas hanya membaca laporan. Jangan tampilkan metrik yang tidak dapat dihitung dari data sumber.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal —
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
- Codex · 2026-12-26 · feat/kontributor-fe-14-16
