# FE-04 · Hubungkan login, sesi, dan pembatasan peran

**Prasyarat** — FE-03

**Area terkait** — modules/auth/Forms.jsx, lib/store.jsx, app/layout.jsx, components/Shell.jsx, app/[role]/[tab]/

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Login email/password di / dan /staf. Setelah sesi valid panggil saya. Gunakan peran_sistem huruf kecil dan HOME untuk navigasi. Jangan mempercayai URL atau metadata pengguna.
2. Pantau perubahan Auth, bersihkan subscription dan data saat logout atau berganti akun. Tunggu resolusi profil sebelum merender tab. Pisahkan akun belum ditautkan dari sesi kedaluwarsa.
3. Putus akses akun demo dan jangan tampilkan data contoh pada sesi nyata. Pertahankan provider toast dan jalur kompilasi untuk modul yang belum dimigrasikan.

## Kriteria selesai

- [x] Uji refresh, logout, tombol kembali, salah portal, anggota membuka /pengawas/kas dan akun Auth tanpa profil.
- [x] Tidak ada kilasan data peran lain, loop redirect atau akses melalui kredensial demo.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Pemilik repo: syahdan-itt, 2026-12-24
- Perubahan atau hasil pemeriksaan —
  - `lib/store.jsx` (ditulis ulang): sesi memakai **Supabase Auth**; peran bisnis diturunkan dari aksi Edge `saya` → `peran_sistem.toLowerCase()`. Sesi disimpan sebagai `{ role, user: profil.id_anggota, profil }`. Tidak ada lagi akun demo / data contoh (`acc: {}`, `anggota: []`, `loans: []`, `notif: []`, `apps: []`).
    - `selesaikan(authSession)`: memanggil `api.panggil("saya")`. Tanpa `peran_sistem` **atau** `403` → `alasan="belum_taut"` (sesi Auth tetap, tidak keluar). `401` → `alasan="kedaluwarsa"` + `supabase.auth.signOut()`.
    - `useEffect`: `supabase.auth.getSession()` untuk restore + `onAuthStateChange` (peristiwa `SIGNED_OUT` → bersihkan; ada sesi → `selesaikan`). Subscription di-`unsubscribe()` saat cleanup. `ready` di-`set` setelah resolusi pertama.
    - `masuk(email,sandi,staf)`: `signInWithPassword` → `selesaikan`. **Salah portal ditolak** (staf di portal anggota / anggota di portal staf → `signOut` + bersihkan + pesan). Pesan khusus untuk jaringan, email belum dikonfirmasi, dan kredensial salah.
    - `logout()`: `signOut` + bersihkan data. `bersihkan()` juga menghapus cache demo lama `nomena2` dari `localStorage`.
    - Toast + bentuk `s` + `STAGES`/`STAGE_ROLE` dipertahankan; aksi lokal modul belum-migrasi (daftar/verif/tambah/ubah/resetPw/nonaktif/ajukan/advance/tolak/bayar/markRead/setJt) tetap ada agar kompilasi hijau.
  - `modules/auth/Forms.jsx` (`LoginForm`): field **Email** + **Kata sandi** (bukan Username), tombol "Memproses…" dengan `disabled` saat `busy` (**cegah submit ganda**), pesan konfigurasi/`pesan` ditampilkan sebagai banner. **Teks akun demo dihapus**. Sukses → `r.replace(/${x.peran}/${HOME[x.peran]})`. Bila sudah login, `useEffect` langsung mengalihkan ke beranda peran (tanpa menampilkan form).
  - `app/[role]/[tab]/RoleTabClient.jsx`: guard `ok = ready && s.session?.role === role && SCREENS[role]?.[tab]`. Selama `!ready` atau `!ok` **mengembalikan `null`** (tidak ada kilasan data peran lain). Redirect memakai `HOME[s.session.role]` (bukan nilai hardcode).
  - `components/Shell.jsx`: `(s.notif ?? [])` agar aman saat daftar notifikasi kosong.
  - `app/layout.jsx` tidak berubah (`<Providers>` sudah membungkus seluruh halaman).
- Perintah, skenario uji dan hasil —
  - `npm run build` (dengan `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` uji) → lulus, 27 halaman statis (22 `/[role]/[tab]` SSG + `/`, `/staf`, `/daftar`, `/_not-found`).
  - `npm run build` (tanpa variabel) → lulus, 27 halaman. Jalur tanpa konfigurasi: `supabase === null` → `ready=true` segera, form menampilkan `pesanKonfigurasi`, `masuk()` menolak dengan pesan actionable (tidak masuk mode demo).
  - `git diff --check` → bersih (hanya peringatan normalisasi CRLF).
  - Skenario (penelusuran jalur kode + build; lihat hambatan):
    - **Refresh** — `trailingSlash` beri `index.html` per rute (FE-01); `getSession()` memulihkan sesi, lalu `selesaikan` memuat `saya`; selama `!ready` tab mengembalikan `null`.
    - **Logout** — `ProfilStaf` memanggil `logout` → `signOut` + bersihkan; `s.session=null` → `ok=false` → redirect ke `/` (anggota) atau `/staf` (staf).
    - **Tombol kembali** — setelah logout, kembali ke rute peran memicu guard (`ready && !ok`) dan redirect; tidak ada render dari cache.
    - **Salah portal** — `masuk` menolak + `signOut` sebelum navigasi, sehingga tidak ada sesi tersisa.
    - **anggota membuka /pengawas/kas** — `SCREENS.pengawas.kas` ada, tetapi `s.session.role ("anggota") ≠ "pengawas"` → `ok=false` → redirect `/anggota/beranda`.
    - **Akun Auth tanpa profil** — `saya` tanpa `peran_sistem`/`403` → `alasan="belum_taut"`, sesi tidak dipakai, `pesan` ditampilkan di layar login, redirect ke `/` atau `/staf`.
  - Kredensial demo: tidak ada akun demo di kode; cache `nomena2` dihapus saat `bersihkan()`.
- Hambatan atau tindak lanjut —
  - Uji E2E langsung terhadap proyek Supabase (**live**) tidak dijalankan: tidak ada kredensial/.env di worktree dan aturan papan melarang mengubah backend/kredensial. Bukti skenario di atas berasal dari penelusuran jalur kode + build statis, bukan sesi nyata.
  - Penonjolan `pesanKonfigurasi` di layar login (tindak lanjut yang dicatat pada FE-02) kini **selesai**.
  - Sisa dokumentasi akun demo di `README.md` (bagian "Akun demo") belum diperbarui; berkas ini di luar area kartu. Diusulkan sebagai kartu dokumentasi terpisah.
  - Kendala lingkungan: peringatan deprecation React 18 pada Next.js 16 (di luar rentang kartu).
