# FE-04 · Hubungkan login, sesi, dan pembatasan peran

**Prasyarat** — FE-03

**Area terkait** — modules/auth/Forms.jsx, lib/store.jsx, app/layout.jsx, components/Shell.jsx, app/[role]/[tab]/

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Login email/password di / dan /staf. Setelah sesi valid panggil saya. Gunakan peran_sistem huruf kecil dan HOME untuk navigasi. Jangan mempercayai URL atau metadata pengguna.
2. Pantau perubahan Auth, bersihkan subscription dan data saat logout atau berganti akun. Tunggu resolusi profil sebelum merender tab. Pisahkan akun belum ditautkan dari sesi kedaluwarsa.
3. Putus akses akun demo dan jangan tampilkan data contoh pada sesi nyata. Pertahankan provider toast dan jalur kompilasi untuk modul yang belum dimigrasikan.

## Kriteria selesai

- [ ] Uji refresh, logout, tombol kembali, salah portal, anggota membuka /pengawas/kas dan akun Auth tanpa profil.
- [ ] Tidak ada kilasan data peran lain, loop redirect atau akses melalui kredensial demo.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal —
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
