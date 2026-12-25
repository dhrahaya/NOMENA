# FE-09 · Hubungkan simulasi dan tiket KTA

**Prasyarat** — FE-07

**Area terkait** — modules/simpan-pinjam/Anggota.jsx → Ajukan, components/ui.jsx

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Panggil simulasi dengan plafon dan tenor. Abaikan respons lama setelah input berubah. Tampilkan pokok, jasa, swkp, bersih dan flag_plafon_khusus.
2. Kirim ajukan setelah konfirmasi dengan id_aturan terbaru, metode TRANSFER/TUNAI, tujuan dan crypto.randomUUID() per tiket. Gunakan ID sama saat retry. Jika 409, cek riwayat sebelum membuat tiket baru.

## Kriteria selesai

- [ ] Contoh Rp12 juta, 12 bulan, jasa 10% menghasilkan Rp1 juta pokok dan Rp100 ribu jasa bulanan. Flag di atas Rp30 juta adalah peringatan.
- [ ] Uji tarif tidak aktif, respons terbalik, klik ganda dan perubahan tarif. Tiket sukses DIAJUKAN.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-09-13`), 2026-12-25
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
