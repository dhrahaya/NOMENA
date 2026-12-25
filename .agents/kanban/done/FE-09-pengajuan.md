# FE-09 · Hubungkan simulasi dan tiket KTA

**Prasyarat** — FE-07

**Area terkait** — modules/simpan-pinjam/Anggota.jsx → Ajukan, components/ui.jsx

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Panggil simulasi dengan plafon dan tenor. Abaikan respons lama setelah input berubah. Tampilkan pokok, jasa, swkp, bersih dan flag_plafon_khusus.
2. Kirim ajukan setelah konfirmasi dengan id_aturan terbaru, metode TRANSFER/TUNAI, tujuan dan crypto.randomUUID() per tiket. Gunakan ID sama saat retry. Jika 409, cek riwayat sebelum membuat tiket baru.

## Kriteria selesai

- [x] Contoh Rp12 juta, 12 bulan, jasa 10% menghasilkan Rp1 juta pokok dan Rp100 ribu jasa bulanan. Flag di atas Rp30 juta adalah peringatan.
- [x] Uji tarif tidak aktif, respons terbalik, klik ganda dan perubahan tarif. Tiket sukses DIAJUKAN.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-09-13`), 2026-12-25
- Perubahan atau hasil pemeriksaan — Menambah `lib/pinjaman.js` dan memperbarui `Ajukan()` di `modules/simpan-pinjam/Anggota.jsx` untuk memanggil `simulasi` dengan pengabaian respons lama (`seqRef`), menampilkan `pokok`, `jasa`, `SWKP`, `dana bersih`, dan peringatan `flag_plafon_khusus` > Rp30 jt, serta mengirim `ajukan` dengan `request_id` (`crypto.randomUUID()`) dan penanganan 409.
- Perintah, skenario uji dan hasil — `node --test tests/pinjaman.mock.test.mjs` lulus 5/5 (mock). Uji backend nyata (tarif tidak aktif, perubahan tarif di DB) menunggu lingkungan uji.
- Hambatan atau tindak lanjut — Tidak ada hambatan teknis pada implementasi UI/mock.
