# Kanban frontend NOMENA

Papan ini memandu integrasi antarmuka Next.js yang sudah ada dengan Supabase. Semua jalur kode di kartu dihitung dari root `NOMENA/`. Mulai dari **FE-01**, kemudian ambil satu kartu siap kerja per sesi.

## Prompt siap pakai

Untuk pembagian rentang FE-XX sampai FE-YY antara pemilik repo dan kontributor, gunakan [prompt kolaborasi melalui PR](PROMPTS.md). Mode itu mengizinkan beberapa kartu berurutan dan pengajuan PR sesuai penugasan. Prompt di bawah untuk satu kartu lokal.

> Baca AGENTS.md, .agents/kanban/README.md dan supabase/README.md. Kerjakan satu kartu siap dengan nomor terkecil atau lanjutkan kartu in-progress milikmu. Sebelum mengubah kode, pindahkan file kartu secara fisik dari not-started ke in-progress dengan git mv, pertahankan nama lengkapnya, isi pelaksana dan tanggal, lalu verifikasi file asal sudah tidak ada. Setelah seluruh kriteria lulus, centang dan catat bukti pengujian di kartu, lalu jalankan git mv dari in-progress ke done. Jika terhambat, catat penyebabnya dan biarkan kartu di in-progress. Verifikasi hanya satu file untuk ID tersebut di ketiga folder. Laporkan path awal, path akhir dan hasil uji. Jangan mengubah backend, deploy, push atau melakukan transaksi produksi. Berhenti setelah satu kartu.

## Cara memakai papan

1. Periksa `git status --short` dan baca kartu sebelum mengedit. Cari dependensi berdasarkan ID file. Lokasi file adalah status resmi, sehingga indeks di bawah tetap berlaku saat kartu berpindah.
2. Pindahkan satu file dari `not-started/` ke `in-progress/` dengan nama tetap. Isi penanggung jawab dan tanggal. Jangan mengambil alih pekerjaan agen lain. File `.gitkeep` hanya menjaga folder kosong di Git.
3. Centang kriteria setelah diuji. Jika terhambat, biarkan kartu di `in-progress/`, tulis penyebab, uji yang belum dilakukan dan langkah lanjut. Jangan mengarang hasil.
4. Pindahkan ke `done/` sesudah semua kriteria terpenuhi, bukti terisi, serta diff diperiksa. Perbarui kartu yang sama tanpa membuat salinan. Untuk tugas verifikasi, hasil pengujian yang lengkap sudah cukup bila kode tidak perlu berubah.

## Urutan dan dependensi

| ID | Hasil yang dituju | Tunggu sampai selesai |
|---|---|---|
| FE-01 | Verifikasi rute dan ekspor statis | Tidak ada |
| FE-02 | Siapkan klien Supabase dan konfigurasi build | FE-01 |
| FE-03 | Buat lapisan baca dan pemanggilan Edge | FE-02 |
| FE-04 | Hubungkan login, sesi, dan pembatasan peran | FE-03 |
| FE-05 | Pisahkan registrasi Auth dan aktivasi anggota | FE-04 |
| FE-06 | Kelola verifikasi dan profil anggota | FE-04 |
| FE-07 | Hubungkan pengaturan PerSus | FE-04 |
| FE-08 | Tampilkan saldo dan transaksi simpanan | FE-06 |
| FE-09 | Hubungkan simulasi dan tiket KTA | FE-07 |
| FE-10 | Terapkan tiga tahap keputusan dan pencairan | FE-09 |
| FE-11 | Hubungkan beranda, riwayat dan profil | FE-09 |
| FE-12 | Ekspor auto-debit per tanggal | FE-04 |
| FE-13 | Impor dan koreksi mutasi bank | FE-12 |
| FE-14 | Hubungkan kas, NPL dan laporan RAT | FE-04 |
| FE-15 | Hubungkan audit dan klaster risiko | FE-06, FE-14 |
| FE-16 | Bersihkan sisa demo dan verifikasi integrasi | FE-05, FE-08, FE-10, FE-11, FE-13, FE-15 |

## Batas teknis

- Baca [aturan repo](../../AGENTS.md), dokumentasi Next.js yang relevan di `node_modules/next/dist/docs/` dan [kontrak Supabase](../../supabase/README.md). G1 Bab 3 dan 5.3 menjelaskan kebutuhan dan peran. G2 bagian 6.1–6.5 memperbarui alur kredit. Bila kontrak belum mendukung aksi di mockup, catat selisihnya. Jangan membuat endpoint fiktif.
- Next.js App Router memakai JavaScript/JSX, Tailwind dan static export ke GitHub Pages. Pertahankan `basePath: '/NOMENA'`, trailing slash, manifest dan PWA. Gunakan Link/router untuk navigasi internal. Jangan menambah server Next.js, middleware autentikasi atau Server Actions yang memerlukan runtime.
- Kedua paket Supabase sudah terpasang. Pakai klien browser, URL dan publishable key sesuai `.env.example`. Jangan mencetak isi .env, token, rekening, sandi atau service_role. Jangan mengubah SQL, Edge Functions, Auth cloud atau konfigurasi organisasi.
- `lib/store.jsx` berisi data demo. Migrasikan bertahap sambil mempertahankan bentuk UI dan toast yang masih digunakan. Auth mengelola sesi. Peran bisnis berasal dari `saya`. Pisahkan data per akun dan kosongkan cache saat logout. URL dan tombol tersembunyi tidak memberikan otorisasi.
- Baca via Supabase dengan RLS. Semua mutasi bisnis melalui Edge Function `nomena`. Simulasi, bunga, status pinjaman, saldo terkunci dan denda mengikuti backend. Gunakan `id_anggota` untuk bisnis, `user_id` untuk relasi Auth. Simpan NIP dan rekening sebagai teks.
- Untuk uji perubahan data gunakan mock atau proyek uji yang disetujui. Proyek bersama pada kontrak adalah produksi. Jangan gunakan data pribadi asli sebagai fixture. Pisahkan bukti uji mock dan hasil nyata.

## Pemeriksaan sebelum selesai

Jalankan `npm run dev` untuk uji tab di `/NOMENA/`, lalu `npm run build` dan `git diff --check` dari root repo. Verifikasi layar 360×800, loading, data kosong, kegagalan jaringan, pembatasan peran dan pencegahan submit ganda bila relevan. Repo saat papan dibuat hanya mendefinisikan skrip dev, build dan start. Catat kendala lingkungan seperti akses font secara terpisah dari bug aplikasi.

## Revisi UI/UX dari Figma

Gunakan [pembagian sprint dan prompt Owner/Contributor](UI-PROMPTS.md) untuk UI-01 sampai UI-10.

[Design System](https://www.figma.com/design/qRMQA8iK7NSdPvV2517euO/NOMENA---WEBSITE-DESIGN?node-id=3-5) · [Mobile Member App](https://www.figma.com/design/qRMQA8iK7NSdPvV2517euO/NOMENA---WEBSITE-DESIGN?node-id=9-2). Gunakan nama layer sebagai acuan, termasuk layar detail di dalam tab. UI-01 sampai UI-10 terpisah dari verifikasi transaksi FE-16. Terapkan aturan perpindahan kartu dengan prefix UI. Hindari perubahan API. Bandingkan dengan desain terbaru sebelum coding.

| Kartu | Layer | Cakupan | Prasyarat |
|---|---|---|---|
| UI-01 | Design System 3:5 | Komponen dan navigasi | — |
| UI-02 | Umum 01, Group 11 | Masuk dan pendaftaran | UI-01 |
| UI-03 | Anggota 01–03 | Beranda, simulasi dan status | UI-01 |
| UI-04 | Anggota 04–07 | Simpanan, angsuran, jatuh tempo dan profil | UI-01 |
| UI-05 | Pengelola 01–02, Pengurus 01, Pengawas 01 | Dashboard staf dan daftar anggota | UI-01 |
| UI-06 | Pengelola 04–05, Pengurus 02–03, Pengawas 02–03 | Antrean dan detail per tahap | UI-01 |
| UI-07 | Pengelola 06–07 | Impor dan auto-debit | UI-01 |
| UI-08 | Pengelola 08–09 | Klaster dan menu lainnya | UI-01 |
| UI-09 | Pengurus 04–05, Pengawas 04–06 | PerSus, RAT, tunggakan dan audit | UI-01 |
| UI-10 | Semua frame | Uji visual lintas peran | UI-02 hingga UI-09 |
