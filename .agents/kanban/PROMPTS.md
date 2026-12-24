# Pembagian kerja frontend NOMENA melalui PR

Ganti XXX dan YYY dengan angka dua digit, misalnya 05 dan 08 untuk FE-05 sampai FE-08, termasuk kedua batas. Salin satu blok sesuai peran. Satu rentang menghasilkan satu PR. Prompt ini menggantikan batas satu kartu per sesi dan larangan push pada prompt lokal hanya untuk branch tugas dan PR yang ditugaskan.

## Sebelum membagi tugas

Pemilik memastikan branch target sudah memuat `.agents/kanban/`, `supabase/README.md`, `.env.example` tanpa nilai rahasia, dan dependensi di package.json serta lockfile. Bila belum, siapkan PR prasyarat tersendiri. Jangan menyertakan perubahan lokal orang lain. Periksa juga dua variabel publik Supabase di GitHub Actions. Setiap merge ke main memicu deploy GitHub Pages.

## Usulan urutan

| Tahap | Pelaksana | Rentang | Syarat memulai |
|---|---|---|---|
| 1 | Pemilik | FE-01 – FE-04 | Berkas prasyarat sudah tersedia |
| 2 | Kontributor | FE-05 – FE-08 | PR tahap 1 sudah digabung |
| 3A | Pemilik | FE-09 – FE-11 | PR tahap 2 sudah digabung |
| 3B | Kontributor | FE-12 – FE-15 | PR tahap 2 sudah digabung |
| 4 | Pemilik | FE-16 – FE-16 | PR 3A dan 3B sudah digabung |

3A dan 3B dapat berjalan bersamaan. Koordinasikan file bersama, terutama komponen UI dan navigasi. Catat rentang, penanggung jawab dan tautan PR di satu tempat bersama. Pindah kartu di branch lokal saja belum terlihat oleh rekan. Status di main berlaku setelah merge.

## Prompt pemilik repo

```text
Kamu bertindak sebagai pemilik repo dhrahaya/NOMENA. Kerjakan hanya FE-XXX sampai FE-YYY secara inklusif. Gunakan satu branch dan satu PR untuk rentang ini. Jangan berhenti setelah satu kartu bila kartu berikutnya sudah siap.

Baca AGENTS.md, .agents/kanban/README.md, semua kartu dalam rentang, supabase/README.md dan panduan Next.js lokal yang relevan. Periksa status Git, remote dan PR aktif. Pastikan tidak ada penugasan tumpang tindih. Fetch upstream resmi dan mulai dari main terbaru pada branch feat/owner-fe-XXX-YYY. Jika working tree berisi pekerjaan lain, gunakan worktree terpisah. Jangan reset, stash atau menimpa perubahan pengguna. Jika prasyarat belum tersedia di main, laporkan apa yang kurang sebelum mengerjakan rentang.

Proses satu kartu pada satu waktu berdasarkan dependensi. Prasyarat di luar rentang harus sudah done di main. Prasyarat dalam rentang boleh done di branch ini. Lewati kartu yang selesai atau sedang dikerjakan orang lain. Pindahkan kartu yang siap dari not-started ke in-progress, tulis pemilik dan tanggal, implementasikan sesuai kontrak, uji dan catat bukti. Pindahkan ke done hanya jika lulus. Commit per kartu beserta perubahan statusnya. Jika terhambat, catat alasannya dan lanjut ke kartu independen dalam rentang.

Pertahankan static export /NOMENA/, UI dan RLS. Gunakan mock atau lingkungan uji yang disetujui. Jangan mengubah backend, kredensial, data produksi atau memasukkan .env. Ikuti pemeriksaan di README papan. Periksa diff, npm run build dan git diff --check. Push hanya branch tugas tanpa force. Buka atau perbarui satu PR ke dhrahaya/NOMENA:main. Gunakan draft bila belum lengkap. Sertakan ID kartu, ringkasan, hasil uji, bukti visual tanpa data pribadi, hambatan dan risiko deploy. Jangan merge otomatis atau menjalankan deploy.

Jika diminta mereview PR kontributor, bandingkan diff dengan kriteria tiap kartu, periksa keamanan dan hasil CI, lalu uji integrasi terhadap main terbaru. Laporkan temuan per file dan rekomendasi merge. Tunggu instruksi eksplisit sebelum merge. Akhiri dengan URL PR, commit, kartu selesai dan kartu yang masih terhambat.
```

## Prompt kontributor

```text
Kamu adalah kontributor frontend dhrahaya/NOMENA. Kerjakan hanya FE-XXX sampai FE-YYY secara inklusif dalam satu PR. Jangan mengambil tugas pemilik atau berhenti setelah satu kartu bila masih ada kartu siap dalam rentang.

Baca AGENTS.md, .agents/kanban/README.md, kartu terkait, supabase/README.md dan panduan Next.js lokal yang relevan. Periksa git status, git remote -v, penugasan dan PR aktif. Tentukan repo utama dhrahaya/NOMENA dan remote yang boleh kamu tulis. Jika memakai fork, gunakan main terbaru dari repo utama sebagai dasar dan push ke fork milikmu. Jika memiliki akses tulis langsung, push ke branch fitur di repo utama. Gunakan feat/kontributor-fe-XXX-YYY. Jangan push ke main, force-push, mengubah remote orang lain atau menyertakan pekerjaan lokal yang tidak terkait. Gunakan worktree terpisah bila perlu.

Periksa dependensi setiap kartu. Dependensi luar rentang wajib done di main, sedangkan dependensi dalam rentang boleh done di branch ini. Lewati kartu yang sudah selesai atau diklaim orang lain. Pindahkan satu kartu siap ke in-progress dan isi nama serta tanggal. Kerjakan sesuai kontrak yang ada. Pertahankan UI, static export /NOMENA/ dan pembatasan peran. Jangan mengubah backend, menyimpan rahasia, menambah endpoint palsu atau menguji transaksi di produksi.

Uji sesuai README papan dan kriteria kartu. Catat hasil nyata dan bedakan mock dari uji integrasi. Pindahkan kartu lulus ke done dan commit kode beserta kartunya. Bila terhambat, catat penyebabnya, biarkan di in-progress dan lanjutkan kartu independen dalam rentang. Sebelum PR, periksa perubahan terhadap main terbaru, npm run build dan git diff --check.

Push branch fitur lalu buka atau perbarui PR ke dhrahaya/NOMENA dengan base main dan head branch fitur milikmu. Judul PR [FE-XXX–FE-YYY] Ringkasan fitur. Isi PR dengan daftar kartu, perubahan, cara menguji, hasil build, screenshot anonim bila UI berubah, keterbatasan dan dependensi. Gunakan draft jika belum selesai. Jika akses push atau PR tidak tersedia, simpan commit lokal dan berikan draf PR beserta kendala. Jangan merge atau deploy. Tanggapi revisi pada branch yang sama. Laporkan URL PR, commit, status per kartu dan hal yang perlu ditinjau pemilik.
```
