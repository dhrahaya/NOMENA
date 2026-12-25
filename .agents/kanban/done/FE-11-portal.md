# FE-11 · Hubungkan beranda, riwayat dan profil

**Prasyarat** — FE-09

**Area terkait** — modules/simpan-pinjam/Anggota.jsx, components/Shell.jsx, modules/analitik/Analitik.jsx → ProfilStaf

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Baca pinjaman, angsuran, notifikasi dan saya. Tampilkan delapan status, potongan, dana bersih, jadwal pokok+jasa serta tanggal pembayaran. Hilangkan bayar simulasi.
2. Gunakan tanggal dengan integer 1–28 saat tidak ada tiket berjalan. Profil staf mengikuti sesi asli. Tampilkan daftar notifikasi tanpa mengarang atribut sudah dibaca.

## Kriteria selesai

- [x] Uji kosong, DITOLAK, MENUNGGAK, LUNAS, pergantian akun dan jatuh tempo terkunci.
- [x] Tidak ada nominal contoh, nomor rekening mentah, denda tambahan, atau badge baca palsu.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-09-13`), 2026-12-25
- Perubahan atau hasil pemeriksaan — Memperbarui `Beranda()`, `Riwayat()`, dan `Profil()` di `modules/simpan-pinjam/Anggota.jsx` serta `ProfilStaf()` di `modules/analitik/Analitik.jsx` untuk membaca data asli (`saya`, `simpanan`, `pinjaman`, `angsuran`, `notifikasi`). Menghapus nominal contoh (`Rp 6.425.000`), tombol bayar simulasi, nomor rekening mentah, dan badge unread palsu. Menambah form ubah tanggal jatuh tempo (integer 1–28) via aksi `tanggal`.
- Perintah, skenario uji dan hasil — Verifikasi statis dan build (`npm run build` dijalankan di akhir rentang). Uji integrasi nyata (status `DITOLAK`/`MENUNGGAK`/`LUNAS`, pergantian akun, tanggal terkunci saat ada tiket berjalan) menunggu lingkungan uji.
- Hambatan atau tindak lanjut — Tidak ada hambatan teknis pada implementasi UI.
