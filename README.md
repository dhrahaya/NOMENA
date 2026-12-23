# NOMENA
 
Aplikasi simpan pinjam **Koperasi Karyawan PLN Semarang** berbasis PWA (mobile-first), dibuat dengan Next.js dan Tailwind CSS.
 
**Demo langsung: https://dhrahaya.github.io/NOMENA/**
 
- Login anggota: https://dhrahaya.github.io/NOMENA/
- Login staf (Pengelola, Pengurus, Pengawas): https://dhrahaya.github.io/NOMENA/staf/
- Pendaftaran anggota baru: https://dhrahaya.github.io/NOMENA/daftar/
 
Aplikasi ini berupa prototipe frontend. Data disimpan di peramban (localStorage) masing-masing pengunjung, tidak ada server atau database, dan tidak dibagikan antar perangkat.
 
## Akun demo
 
Kata sandi semua akun: `demo123`
 
| Peran | Username | Halaman login |
|---|---|---|
| Anggota | `sari`, `budi`, `dewi` | `/` |
| Pengelola | `pengelola` | `/staf/` |
| Pengurus | `pengurus` | `/staf/` |
| Pengawas | `pengawas` | `/staf/` |
 
Anggota baru bisa mendaftar lewat halaman Daftar. Akunnya aktif setelah diverifikasi oleh Pengelola.
 
## Fitur
 
**Anggota**
- Beranda: pinjaman aktif, sisa pokok, angsuran berikutnya, dan pemberitahuan.
- Ajukan pinjaman KTA dengan simulasi tenor 12/24/36/48 bulan, lalu pantau status dan alasan penolakan.
- Simpanan, riwayat angsuran (dengan simulasi bayar cicilan), dan profil (ubah tanggal jatuh tempo).
 
**Pengelola**
- Keanggotaan: cari, verifikasi pendaftar, tambah anggota, ubah data, reset sandi, nonaktifkan atau aktifkan akun.
- Analisis kredit, rekonsiliasi mutasi bank, dan tagihan auto-debit.
 
**Pengurus**
- Persetujuan pengajuan, tarif PerSus, dan laporan R&T.
 
**Pengawas**
- Validasi akhir (pencairan), tunggakan NPL, laporan triwulan, dan jejak audit.
 
**Alur persetujuan berjenjang:** Anggota mengajukan, lalu Pengelola menganalisis, Pengurus menyetujui, dan Pengawas memvalidasi. Setelah itu dana cair dan jadwal angsuran dibuat. Penolakan di tahap mana pun wajib disertai alasan, dan anggota diberi notifikasi di setiap perubahan status. Semua tindakan tercatat di jejak audit.
 
## Menjalankan di komputer
 
Prasyarat: [Node.js](https://nodejs.org) versi LTS.
 
```bash
npm install
npm run dev
```
 
Buka **http://localhost:3000/NOMENA/** (perhatikan `/NOMENA/` di belakang alamat).
 
## Struktur proyek (mengikuti CMP-01)
 
```
app/                      rute Next.js (login, /staf, /daftar, /[role]/[tab])
components/               Shell (header, navigasi bawah, tombol Keluar), ui, RoleTab
lib/store.jsx             data sementara di localStorage + aksi aplikasi
lib/nav.js                menu per peran
modules/auth/             login, pendaftaran, keanggotaan (Modul Auth & RBAC)
modules/simpan-pinjam/    layar Anggota (Modul Core Simpan Pinjam)
modules/approval/         Analisis, Persetujuan, Validasi (Modul Approval Workflow)
modules/rekonsiliasi/     Mutasi, Tagihan (Modul Rekonsiliasi & Tagihan)
modules/analitik/         Kas, Laporan, NPL, Audit, Tarif (Modul Analitik & Audit)
public/                   manifest.json, service worker, ikon PWA
.github/workflows/        deploy otomatis ke GitHub Pages
```
 
## Deploy ke GitHub Pages
 
Setiap perubahan yang dikirim (push) ke branch `main` otomatis dibangun dan dipasang oleh GitHub Actions (`.github/workflows/deploy.yml`).
 
Pengaturan satu kali: di repository buka **Settings → Pages**, lalu pada **Source** pilih **GitHub Actions**.
 
Konfigurasi situs statis ada di `next.config.js` (`output: "export"`, `basePath: "/NOMENA"`). Kalau nama repository diganti, ubah `basePath` di `next.config.js`, `lib/base.js`, dan alamat di `public/manifest.json`.
 
## Catatan pengembangan lanjutan
 
Prototipe ini belum sepenuhnya sesuai diagram arsitektur (DEP-01 dan CMP-01):
 
- Backend Laravel (PHP 8.2) dengan PostgreSQL 16 belum ada. Ganti isi aksi di `lib/store.jsx` dengan panggilan API HTTPS.
- Login masih berupa pencocokan username dan password di peramban. Versi sebenarnya memakai JWT dan password ter-hash.
- Pembatasan peran (RBAC) baru ada di sisi tampilan dan harus diulang di backend.
- Cron auto-debit (tanggal 25 dan akhir bulan) dan enkripsi data AES-256 baru berupa rancangan di diagram.
- Ikon PWA masih placeholder dan perlu diganti dengan logo koperasi.
 
