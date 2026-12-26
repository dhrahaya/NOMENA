# FE-15 · Hubungkan audit dan klaster risiko

**Prasyarat** — FE-06, FE-14

**Area terkait** — modules/analitik/Analitik.jsx → Audit, Lainnya, modules/auth/Keanggotaan.jsx, lib/nav.js

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Sediakan akses audit_log baca saja untuk tiga petugas melalui jalur yang dapat dijangkau. Urutkan id_log menurun dan gunakan pagination. Batasi rincian sensitif.
2. Hanya Pengelola dapat memanggil klaster. Segarkan klaster_risiko dan jelaskan syarat enam bulan serta minimal tiga peserta. Label hanya informasi.

## Kriteria selesai

- [ ] Uji hasil 0, nilai null, peran tanpa izin dan perpindahan halaman.
- [ ] Tidak ada edit/hapus audit dan keputusan kredit otomatis. Bila menambah tab, pastikan static params ikut diperbarui.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal —
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
- Codex · 2026-12-26 · feat/kontributor-fe-14-16
