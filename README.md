# NOMENA

Aplikasi simpan pinjam **Koperasi Karyawan PLN Semarang** berbasis PWA (mobile-first), dibuat dengan Next.js, Tailwind CSS, dan **Supabase** (Auth, PostgreSQL + RLS, serta Edge Function `nomena`).

**Demo langsung: https://dhrahaya.github.io/NOMENA/**

- Login anggota: https://dhrahaya.github.io/NOMENA/
- Login staf (Pengelola, Pengurus, Pengawas): https://dhrahaya.github.io/NOMENA/staf/
- Pendaftaran akun baru: https://dhrahaya.github.io/NOMENA/daftar/

Frontend diekspor sebagai situs statis (`output: "export"`) ke GitHub Pages. Seluruh autentikasi memakai Supabase Auth, pembacaan data memakai RLS melalui browser client, dan mutasi bisnis dikirim ke Edge Function `nomena`. Mode demo `localStorage` lama telah dilepas (cache demo lama otomatis dibersihkan saat logout/reset sesi).

## Akun & Autentikasi

Akun demo (`demo123`) sudah tidak digunakan. Aplikasi sekarang memakai **email dan kata sandi** melalui Supabase Auth (termasuk fitur **Lupa kata sandi** dan **Perbarui kata sandi**).

- **Pendaftaran anggota (`/daftar/`)**: hanya membuat akun Supabase Auth dan tidak langsung memberi akses koperasi. Akun baru aktif setelah email dikonfirmasi dan diverifikasi/ditautkan oleh **Pengelola** lewat aksi `daftar`.
- **Akun staf (`PENGELOLA`, `PENGURUS`, `PENGAWAS`)**: didaftarkan oleh administrator database menggunakan `private.petugas_baru(...)` setelah email petugas terkonfirmasi. Lihat detailnya di [supabase/README.md](supabase/README.md).
- **Otorisasi peran**: peran bisnis dibaca dari aksi Edge `saya` (`peran_sistem`), sedangkan pembatasan data dijalankan di database melalui RLS.

## Fitur & Status Integrasi

Integrasi frontend dilacak pada papan kanban di [.agents/kanban/](.agents/kanban/README.md).

**Sudah terhubung ke Supabase (FE-01 s.d. FE-16)**

- **Autentikasi & sesi** (`/` , `/staf/`, `/daftar/`): login Supabase Auth, lupa/perbarui sandi, deteksi akun belum ditautkan (`403`), dan pemisahan registrasi Auth dari aktivasi anggota.
- **Anggota**:
  - Beranda: ringkasan pinjaman aktif, **pengingat tenggat pembayaran in-app** (cicilan belum lunas yang lewat jatuh tempo, hari ini, dan H-1 s.d. H-7 WIB), notifikasi, dan status pengajuan.
  - Ajukan pinjaman KTA: simulasi tenor 12/24/36/48 bulan berdasarkan tarif PerSus aktif, pengajuan dengan `request_id`, metode `TRANSFER`/`TUNAI`.
  - Simpanan: saldo per jenis (`POKOK`, `WAJIB`, `SWKP`, `SUKARELA`, `KHUSUS`) yang dihitung dari transaksi `nominal × arah`.
  - Riwayat & profil: pemantauan angsuran serta pengaturan tanggal jatuh tempo (1–28, default 25, terkunci selama ada pengajuan berjalan).
- **Pengelola**:
  - Keanggotaan: daftar berhalaman (pagination), pencarian & filter klaster risiko, badge risiko berwarna, verifikasi/aktivasi anggota (`daftar`), ubah profil, penonaktifan (`keluar`), serta catat transaksi setor/tarik simpanan (`setor`, `tarik`).
  - Analisis & pencairan: analisis kredit (dengan nama peminjam & badge klaster risiko informatif), keputusan tahap Pengelola, dan konfirmasi pencairan fisik (`cair`) dengan nomor bukti unik.
  - Tagihan auto-debit: ekspor tagihan bulanan per tanggal (XLSX/CSV).
  - Mutasi bank: unggah berkas mutasi CSV/XLSX (maks. 2 MB) dan koreksi anomali/belum teridentifikasi.
  - Klaster risiko (v2): tersedia di dropdown **Lainnya · Klasterisasi anggota** pada menu **Profil** (dapat diakses ketiga staf; hitung ulang khusus Pengelola). Berisi bar distribusi & persentase, tren bulanan (`klaster_riwayat`), daftar anggota dengan pencarian/filter & detail faktor risiko (`klaster_hasil`: skor, rasio telat, kredit baru 6 bln, saldo sukarela, alasan), scaling `log1p` tahan outlier, dan guardrail absolut (tetap bersifat informasi, syarat 6 bulan & minimal 3 peserta). UI memiliki fallback aman jika migrasi v2 belum dipasang. Rute lama `/pengelola/lainnya` otomatis diarahkan ke `/pengelola/profil`.
- **Pengurus**:
  - Persetujuan pengajuan tahap Pengurus.
  - Tarif PerSus: daftar tarif aktif/riwayat dan penambahan versi tarif baru per tenor (input persen manusia dikonversi otomatis ke pecahan).
- **Pengawas**:
  - Validasi pengajuan tahap Pengawas.
- **Analitik & Audit (semua staf)**:
  - Kas, NPL, dan Laporan (`modules/analitik/Analitik.jsx`, `lib/analitik.js`): filter rentang tanggal ISO (default triwulan, maks. 366 hari), posisi NPL saat ini, serta ekspor laporan PDF/XLSX/CSV (Pengawas baca saja).
  - Jejak Audit: baca `audit_log` berhalaman (diurutkan `id_log` menurun, tanpa edit/hapus) dengan pembatasan rincian sensitif, tersedia di dropdown **Jejak audit** pada menu **Profil**.
- **Pembersihan demo & cache PWA (FE-16)**: sisa aksi demo di `lib/store.jsx` sudah dihapus, cache `public/sw.js` dibatasi ke aset statis (tidak menyimpan sesi/respons finansial/unduhan), dan alur integrasi end-to-end sudah diverifikasi di Docker Supabase lokal (lihat [Verifikasi FE-16](#verifikasi-fe-16-sebelum-rilis)).

**Alur persetujuan berjenjang:** Anggota mengajukan tiket KTA → **Pengelola** menganalisis dan memutus (`DISETUJUI`/`DITOLAK`) → **Pengurus** memutus → **Pengawas** memutus → **Pengelola** mengonfirmasi pencairan fisik (`cair`) dengan bukti unik. Kontrak lengkap API Edge dan skema database ada di [supabase/README.md](supabase/README.md).

## Konfigurasi Environment

Salin [`.env.example`](.env.example) menjadi `.env.local` (jangan di-commit) dan isi nilainya:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

- Gunakan **publishable/anon key** dari proyek Supabase. Jangan pernah menaruh `service_role` di kode frontend, `.env.local` klien, atau repository.
- Untuk build CI/GitHub Pages, kedua variabel tersebut diisi lewat **GitHub Actions → Settings → Secrets and variables → Actions → Variables**.
- Pada Supabase Auth (**Authentication → URL Configuration**), pastikan **Site URL** dan **Redirect URLs** mencakup alamat frontend dengan akhiran `/NOMENA/` (mis. `https://<akun>.github.io/NOMENA/` dan `http://localhost:3000/NOMENA/`).

## Menjalankan di komputer

Prasyarat: [Node.js](https://nodejs.org) versi LTS (CI menggunakan Node 22).

```bash
npm install
cp .env.example .env.local
# isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

Buka **http://localhost:3000/NOMENA/** (perhatikan `/NOMENA/` di belakang alamat).

Untuk membangun ekspor statis ke folder `./out`:

```bash
npm run build
```

## Pengujian

**Unit test mock frontend (`tests/`)** — berjalan dengan `node:test` tanpa jaringan maupun proyek Supabase nyata:

```bash
node --test tests/*.mock.test.mjs
```

Mencakup `anggota`, `api`, `auth`, `pinjaman`, `rekonsiliasi`, `simpanan`, `tarif`, `analitik`, dan `workflow`.

**Uji backend (`supabase/tests/`)** — lihat panduan lengkap di [supabase/README.md](supabase/README.md):

- Uji impor mutasi & AES (Deno, mock Auth/RPC): `deno test --node-modules-dir=none --allow-read --allow-env supabase/tests/import_test.js`
- Uji alur SQL (`supabase/tests/workflow.sql`): jalankan **hanya** di database uji kosong setelah migrasi (transaksi di-rollback).

## Struktur proyek

```
.agents/kanban/           papan tugas integrasi (not-started, in-progress, done), PROMPTS.md, dan UI-PROMPTS.md
.github/workflows/        deploy otomatis ke GitHub Pages (deploy.yml)
.env.example              templat variabel build Supabase browser
AGENTS.md                 aturan pengembangan Next.js untuk agen
app/                      rute Next.js (/, /staf, /daftar, /[role]/[tab]/page.jsx & RoleTabClient.jsx)
components/               Shell (header, navigasi bawah) dan komponen UI (ui.jsx)
lib/
  supabase.js             klien tunggal Supabase browser & validasi env build
  api.js                  lapisan baca RLS (pagination) & pemanggilan Edge Function `nomena`
  auth.js                 helper Supabase Auth (daftar, lupa/perbarui sandi, URL redirect)
  store.jsx               context sesi Auth, resolusi profil (`saya`), toast, pembersihan cache lama
  nav.js                  daftar menu dan halaman awal per peran
  analitik.js             helper rentang tanggal, pemetaan kas/NPL/laporan, dan audit
  anggota.js              validasi & pemetaan domain keanggotaan
  tarif.js                validasi & konversi tarif PerSus
  simpanan.js             perhitungan saldo & validasi setor/tarik simpanan
  pinjaman.js             validasi simulasi, pengajuan KTA, persetujuan, dan pencairan
  rekonsiliasi.js         validasi tagihan auto-debit, berkas mutasi bank, dan koreksi anomali
modules/
  auth/                   form login/daftar/lupa sandi (Forms.jsx) dan manajemen keanggotaan (Keanggotaan.jsx)
  simpan-pinjam/          layar Anggota: Beranda, Ajukan, Simpanan, Riwayat, Profil (Anggota.jsx)
  approval/               layar Analisis, Persetujuan, Validasi, dan Pencairan (Approval.jsx)
  rekonsiliasi/           layar Mutasi dan Tagihan auto-debit (Rekon.jsx)
  analitik/               layar Kas, Laporan, NPL, Audit, Tarif, Lainnya, ProfilStaf (Analitik.jsx)
public/                   manifest.json, sw.js, ikon PWA, .nojekyll
supabase/
  README.md               kontrak Edge Function, RLS, rekonsiliasi, cron, dan operasi backend
  config.jsonc            konfigurasi lokal Supabase CLI
  functions/nomena/       Edge Function `nomena` (index.js)
  migrations/             migrasi skema database, RBAC, RPC, dan akses
  tests/                  uji SQL (workflow.sql) dan Deno (import_test.js)
tests/                    unit test mock frontend (`*.mock.test.mjs`) dan skrip uji lokal FE-16 (`fe16-local.ps1`, `local/fe16.local.mjs`)
```

## Deploy ke GitHub Pages

Setiap push ke branch `main` otomatis dibangun dan dipasang oleh GitHub Actions ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)).

Pengaturan repository:

1. Buka **Settings → Pages**, lalu pada **Source** pilih **GitHub Actions**.
2. Buka **Settings → Secrets and variables → Actions → Variables**, lalu tambahkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

Konfigurasi situs statis ada di [`next.config.js`](next.config.js) (`output: "export"`, `basePath: "/NOMENA"`, `trailingSlash: true`). Jika nama repository diganti, perbarui `basePath` di `next.config.js`, alamat di `public/manifest.json`, dan path kembali Auth di `lib/auth.js` (`urlKembaliAuth`).

## Catatan pengembangan lanjutan

- Terapkan migrasi klaster v2 (`supabase/migrations/20261229100000_klaster_v2.sql`) ke proyek Supabase cloud lewat `supabase db push` atau SQL Editor, lalu jalankan **Jalankan klaster** sekali sebagai Pengelola agar tabel `klaster_hasil` dan `klaster_riwayat` terisi (Edge Function & `pg_cron` tidak perlu diubah).
- Lanjutkan revisi UI/UX berdasarkan desain Figma pada kartu **UI-01 s.d. UI-10** di `.agents/kanban/not-started/`; lihat pembagian sprint dan aturan di [.agents/kanban/UI-PROMPTS.md](.agents/kanban/UI-PROMPTS.md).
- Validasi ulang terhadap lingkungan staging/produksi Supabase cloud sebelum rilis (FE-16 baru diverifikasi terhadap Docker Supabase lokal dan browser mock).
- Pastikan SMTP, Site URL, dan Redirect URLs Supabase Auth cloud sudah dikonfigurasi sebelum produksi.
- Beberapa parameter keamanan lanjutan (mis. Argon2id, JWT sangat pendek, TLS 1.3 eksklusif) masih perlu diverifikasi terhadap lingkungan cloud; detail selengkapnya ada di [supabase/README.md](supabase/README.md).
- Ikon PWA (`public/icon-192.png`, `public/icon-512.png`) masih placeholder dan perlu diganti dengan logo resmi koperasi.

## Verifikasi FE-16 sebelum rilis

Kartu [FE-16](.agents/kanban/done/FE-16-qa.md) sudah lulus uji integrasi di Docker Supabase lokal (26 Desember 2026) dan uji mock browser 360×800. Daftar di bawah tetap digunakan sebagai checklist sebelum rilis ke cloud/staging:

- Gunakan Node 22, `npm ci`, `node --test tests/*.mock.test.mjs` dan `npm run build`. GitHub Pages memerlukan Actions Variables `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` saat build. Jangan gunakan service role. Publikasikan `out` dengan base path `/NOMENA/`.
- Atur Site URL dan daftar redirect Auth untuk konfirmasi serta pemulihan ke https://dhrahaya.github.io/NOMENA/ dan izinkan http://localhost:3000/NOMENA/ untuk pengembangan. Sesuaikan origin untuk fork atau staging.
- Uji transaksi hanya di Supabase lokal atau staging terisolasi. Gunakan tiga petugas dan satu calon anggota sintetis, konfirmasi email, tautkan melalui Pengelola, lalu buat PerSus lewat Pengurus. Simulasikan dan ajukan tiket, lakukan analisis dan tiga persetujuan, catat pencairan, ekspor tagihan, impor mutasi uji sesuai periode, lalu cocokkan laporan, notifikasi dan audit. Ulangi akses lintas peran, logout dan refresh. Simpan bukti tanpa identitas atau token di kartu FE-16.
- Tes mock memeriksa kontrak payload. Hasil mock tidak membuktikan pengiriman email, otorisasi database maupun mutasi saldo aktual.

### Menjalankan FE-16 di Docker lokal

Gunakan stack NOMENA terisolasi tanpa data berharga. Uji membuat akun sintetis dan mengganti tarif aktif tenor 12 bulan pada database lokal. Data uji tetap ada untuk pemeriksaan. Jangan jalankan pada stack lokal milik tim yang sedang dipakai.

Dari root repo dengan Docker Desktop, Node 22+, PowerShell dan Supabase CLI 3.8 jalankan

```powershell
supabase start -x realtime,storage-api,imgproxy,postgres-meta,studio,logflare,vector,supavisor
./tests/fe16-local.ps1
```

Jika CLI tidak ada di PATH, gunakan parameter `-Cli` dengan lokasi executable. Skrip mengambil kunci lokal dari CLI tanpa mencetaknya, membaca Mailpit port 54324 dan menggunakan Auth, Edge serta PostgREST di port 54321. SQL melalui container supabase_db_NOMENA hanya untuk menyiapkan petugas, membaca tanggal WIB dan memajukan jadwal tiket sintetis satu bulan agar cicilan pertama dapat diuji hari ini. Pengujian integrasi ini terpisah dari uji navigasi browser.

Jika mount Windows berhenti di langkah Edge Functions, mulai stack lokal dengan tambahan `,edge-runtime` pada daftar pengecualian. Gunakan cara berikut hanya untuk stack NOMENA lokal tersebut dengan Docker Desktop Linux. Jangan menjalankan dua runtime untuk alias yang sama. Salinan kode dalam container harus diperbarui bila fungsi berubah.

```powershell
$line = supabase status -o env | Select-String '^SERVICE_ROLE_KEY='
$env:SUPABASE_SERVICE_ROLE_KEY = $line.ToString().Split('=',2)[1].Trim('"')
try {
  docker create --name nomena-fe16-copy --network supabase_network_NOMENA --network-alias supabase_edge_runtime_NOMENA -e SUPABASE_SERVICE_ROLE_KEY -e SUPABASE_URL=http://supabase_kong_NOMENA:8000 public.ecr.aws/supabase/edge-runtime:v1.83.0 start --port 8081 --main-service /app
  if ($LASTEXITCODE) { throw "Periksa nama dan jaringan container" }
  docker cp ./supabase/functions/nomena nomena-fe16-copy:/app
  docker start nomena-fe16-copy
} finally {
  $env:SUPABASE_SERVICE_ROLE_KEY = $null
}
```

Tunggu POST tanpa sesi ke http://127.0.0.1:54321/functions/v1/nomena menghasilkan 401 sebelum menjalankan tes. Setelah selesai, hentikan container tambahan dengan `docker stop nomena-fe16-copy` sebelum `supabase stop`.
