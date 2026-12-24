# FE-05 · Pisahkan registrasi Auth dan aktivasi anggota

**Prasyarat** — FE-04

**Area terkait** — app/daftar/page.jsx, modules/auth/Forms.jsx, app/page.jsx, app/staf/page.jsx

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Gunakan signUp email/password dan tampilkan langkah konfirmasi email serta verifikasi Pengelola. Pengguna umum tidak boleh memanggil aksi daftar.
2. Tambahkan alur lupa sandi dan pembaruan sandi via Auth. Gunakan URL kembali yang tersedia pada static export dengan /NOMENA/. Dokumentasikan URL yang harus diizinkan admin.

## Kriteria selesai

- [x] Uji email belum terkonfirmasi, tautan pemulihan kedaluwarsa dan akun yang belum ditautkan memakai mock.
- [x] Tidak ada sandi tersimpan di store atau form reset sandi orang lain.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor: syahdan-itt, 2026-12-24, branch feat/kontributor-fe-05-08
- Perubahan atau hasil pemeriksaan —
  - Baru `lib/auth.js`: alur Auth di luar React (`buatAuth` + instance `auth`). Fungsi `daftar` (signUp), `lupa` (resetPasswordForEmail), `perbarui` (updateUser) serta helper `urlKembaliAuth` dan `alasanSesi`. Tidak menyimpan sandi di mana pun; hanya memakai sesi hasil Auth. `emailRedirectTo`/`redirectTo` memakai `${origin}/NOMENA/` (fallback `/NOMENA/` saat tanpa window) agar cocok dengan static export `basePath: '/NOMENA'`.
  - `lib/store.jsx`: impor `auth`/`alasanSesi`; `init` tidak punya penyimpanan kredensial; helper `hashPemulihan`; state `pemulihan` + `pemulihanRef`; `selesaikan` berhenti saat mode pemulihan dan memetakan error lewat `alasanSesi` (403 belum ditautkan, 401 kedaluwarsa → signOut). `onAuthStateChange` menangani `PASSWORD_RECOVERY` (aktifkan layar perbarui sandi) dan `SIGNED_OUT` (reset mode pemulihan). Aksi baru: `authDaftar`, `lupaSandi`, `perbaruiSandi`, `selesaiPemulihan`. Aksi lokal `daftar` (yang menyimpan sandi di `acc`) dihapus karena registrasi kini memakai Supabase Auth.
  - `modules/auth/Forms.jsx`: `DaftarForm` memakai `authDaftar` (signUp email/password) — field Email/Kata sandi/Konfirmasi, diikuti layar “Konfirmasi email” + catatan verifikasi Pengelola. Field Username, unggahan KTP/bukti, dan NIK/kategori/unit/rekening dihapus dari registrasi publik (data keanggotaan didaftarkan Pengelola via aksi Edge `daftar`). Tambah layar `LupaSandiForm` (kirim tautan ke email sendiri) dan `PerbaruiSandiForm` (dipicu `pemulihan`/`PASSWORD_RECOVERY`, memakai `perbaruiSandi` + `selesaiPemulihan`). `LoginForm` menampilkan tautan “Lupa kata sandi?”.
  - Tidak ada sandi tersimpan: store hanya menyimpan `s.session` hasil Auth; layar lupa memperoleh tautan ke email sendiri (bukan form reset sandi anggota lain); aksi lokal berbasis `acc` (verif/tambah/ubah/resetPw/nonaktif) adalah lingkup FE-06 (Keanggotaan) dan sudah tidak dapat menyimpan apa pun sejak `init.acc` dihapus di FE-04.
- Perintah, skenario uji dan hasil —
  - `node --test tests/auth.mock.test.mjs` → tests 14 / pass 14 / fail 0. Skenario mock: email/sandi kosong, sandi <6, perlu konfirmasi email (session null), `emailRedirectTo` = `/NOMENA/`, email sudah terdaftar lewat pesan error dan lewat `identities` kosong, kegagalan jaringan, lupa sandi, sandi pendek, **tautan pemulihan kedaluwarsa**, perbarui sandi sukses, serta **akun belum ditautkan (403)** dan **sesi kedaluwarsa (401)** lewat `alasanSesi`.
  - `npm run build` dengan `NEXT_PUBLIC_SUPABASE_URL`/`_PUBLISHABLE_KEY` → 27 halaman sukses. `npm run build` tanpa variabel → 27 halaman sukses (banner konfigurasi tampil, bukan mode demo).
  - `git diff --check` → bersih (hanya normalisasi LF→CRLF lingkungan).
  - Layar `PerbaruiSandiForm` muncul lewat deteksi hash `type=recovery` saat mount dan peristiwa `PASSWORD_RECOVERY`; `selesaiPemulihan` memutus sesi pemulihan, membersihkan hash URL, dan memaksa login ulang.
- Hambatan atau tindak lanjut —
  - URL yang WAJIB diizinkan admin di Supabase (Authentication → URL Configuration): Site URL `https://<akun>.github.io/NOMENA/`; Redirect URLs `https://<akun>.github.io/NOMENA/` dan `http://localhost:3000/NOMENA/`. Didokumentasikan pada komentar `lib/auth.js`.
  - Uji E2E ke Supabase live tidak dijalankan (tanpa kredensial; aturan melarang memakai proyek bersama untuk uji data). Bukti di sini murni mock, dipisahkan dari hasil nyata.
  - Peringatan lingkungan: `MODULE_TYPELESS_PACKAGE_JSON` pada `node --test` dan deprecation React 18 pada Next 16 — di luar lingkup kartu.
