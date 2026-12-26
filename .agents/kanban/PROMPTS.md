# Pembagian kerja frontend NOMENA melalui PR

Untuk revisi Figma UI-01 hingga UI-10, gunakan [prompt khusus UI/UX](UI-PROMPTS.md). Panduan di bawah berlaku untuk kartu FE.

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

## Cara menugaskan rentang

Salin seluruh blok peran di bawah. Ganti XXX dan YYY pada rentang dan nama branch. Jika branch tugas sudah ada, lanjutkan di worktree yang sesuai. Jangan membuat branch kedua untuk pekerjaan yang sama. Dua commit per kartu yang selesai membuat perpindahan sementara ke `in-progress` dapat diaudit. Untuk melihat status selama pengerjaan, buka branch tugas dan periksa commit yang sudah di-push.

## Prompt pemilik repo

```text
Kamu bertindak sebagai pemilik repo dhrahaya/NOMENA. Kerjakan hanya FE-XXX sampai FE-YYY secara inklusif. Gunakan satu branch dan satu PR untuk rentang ini. Jangan berhenti setelah satu kartu bila kartu berikutnya sudah siap.

Jika branch tugas sudah ada, lanjutkan di worktree itu dan jangan membuat ulang branch. Baca AGENTS.md, .agents/kanban/README.md, semua kartu dalam rentang, supabase/README.md dan panduan Next.js lokal yang relevan. Periksa status Git, remote dan PR aktif. Pastikan tidak ada penugasan tumpang tindih. Fetch upstream resmi dan mulai dari main terbaru pada branch feat/owner-fe-XXX-YYY. Jika working tree berisi pekerjaan lain, gunakan worktree terpisah. Jangan reset, stash atau menimpa perubahan pengguna. Jika prasyarat belum tersedia di main, laporkan apa yang kurang sebelum mengerjakan rentang.

WAJIB MEMINDAHKAN FILE KARTU DI DISK. Kerjakan satu kartu setiap kali. Perubahan pada checklist, daftar tugas internal agen atau pesan chat saja tidak mengubah status papan. Jangan menunggu semua fitur selesai untuk memindahkan kartu.

1. Sebelum implementasi, jalankan git branch --show-current, git status --short dan git ls-files -- .agents/kanban dari root worktree tugas. Cari nama file sebenarnya berdasarkan ID di ketiga folder. Pastikan hanya ada satu file per ID di disk dan Git. Jika duplikat atau hilang, laporkan konflik tanpa membuat salinan.
2. Periksa dependensi. Dependensi di luar rentang harus done di main terbaru dan tersedia di branch kerja. Dependensi dalam rentang boleh done di branch ini. Biarkan kartu yang belum siap di not-started dan sebutkan ID penghambat. Lewati kartu done atau milik orang lain. Lanjutkan kartu in-progress milikmu dari bukti terakhir tanpa mengulang commit mulai.
3. Untuk kartu siap, jalankan git mv sebelum menyentuh kode fitur. Ganti NAMA.md dengan nama lengkap termasuk ID dan slug dari langkah 1. Pertahankan nama file.
   git mv -- ".agents/kanban/not-started/NAMA.md" ".agents/kanban/in-progress/NAMA.md"
   Isi penanggung jawab, tanggal dan branch di Catatan eksekusi pada file tujuan. Kemudian jalankan
   git add -- ".agents/kanban/in-progress/NAMA.md"
   git diff --cached --name-status
   git commit -m "chore(kanban): mulai FE-NN"
   Periksa git ls-tree -r --name-only HEAD -- .agents/kanban dan pastikan ID hanya muncul di in-progress. Ganti FE-NN dengan ID aktual di semua perintah. Sebelum setiap commit pastikan staging hanya berisi perubahan tugas ini.
4. Implementasikan kartu dan jalankan seluruh pemeriksaan README serta kriteria kartu. Di file in-progress, centang hanya kriteria yang terbukti, catat perintah, skenario, hasil nyata, jenis pengujian dan hambatan. Jika ada uji wajib gagal atau belum dijalankan, pertahankan file di in-progress, commit catatan hambatan dan lanjut ke kartu independen yang siap. Jangan melewati in-progress atau mengembalikan kartu terhambat ke not-started.
5. Jika semua kriteria lulus, segera pindahkan kartu sebelum memulai kartu berikutnya.
   git mv -- ".agents/kanban/in-progress/NAMA.md" ".agents/kanban/done/NAMA.md"
   git add -- ".agents/kanban/done/NAMA.md"
   Stage juga file implementasi dan pengujian terkait secara eksplisit. Jangan gunakan git add . atau git add -A.
   git diff --cached --check
   git diff --cached --name-status
   git commit -m "feat(frontend): selesaikan FE-NN dan pindahkan kartu ke done"
   Untuk tugas verifikasi tanpa perubahan fitur, gunakan awalan chore(kanban).
6. Periksa git ls-tree -r --name-only HEAD -- .agents/kanban dan lokasi aktual di disk. Setiap ID selesai wajib hanya ada di done, tanpa salinan di folder asal. Jika git mv atau commit gagal, perbaiki penyebabnya sebelum mengklaim sukses. Jangan memindahkan .gitkeep. Ulangi langkah 1–6 sampai semua ID dalam rentang sudah diperiksa.
7. Push commit mulai dan selesai ke branch tugas sesuai aturan peran. Verifikasi remote setelah push. Sertakan di PR dan laporan akhir tabel ID | lokasi awal | lokasi akhir | SHA mulai | SHA selesai | hasil uji atau hambatan. Gunakan tanda — untuk langkah yang belum terjadi. Bandingkan riwayat commit karena diff akhir PR bisa hanya menampilkan not-started ke done. Jangan menyatakan status main sudah berubah sebelum PR digabung.

Pertahankan static export /NOMENA/, UI dan RLS. Gunakan mock atau lingkungan uji yang disetujui. Jangan mengubah backend, kredensial, data produksi atau memasukkan .env. Ikuti pemeriksaan di README papan. Periksa diff, npm run build dan git diff --check. Push hanya branch tugas tanpa force. Buka atau perbarui satu PR ke dhrahaya/NOMENA:main. Gunakan draft bila belum lengkap. Sertakan ID kartu, ringkasan, hasil uji, bukti visual tanpa data pribadi, hambatan dan risiko deploy. Jangan merge otomatis atau menjalankan deploy.

Jika diminta mereview PR kontributor, bandingkan diff dengan kriteria tiap kartu, periksa keamanan dan hasil CI, lalu uji integrasi terhadap main terbaru. Laporkan temuan per file dan rekomendasi merge. Tunggu instruksi eksplisit sebelum merge. Akhiri dengan URL PR, commit, kartu selesai dan kartu yang masih terhambat.
```

## Prompt kontributor

```text
Kamu adalah kontributor frontend dhrahaya/NOMENA. Kerjakan hanya FE-XXX sampai FE-YYY secara inklusif dalam satu PR. Jangan mengambil tugas pemilik atau berhenti setelah satu kartu bila masih ada kartu siap dalam rentang.

Jika branch tugas sudah ada, lanjutkan di worktree itu dan jangan membuat ulang branch. Baca AGENTS.md, .agents/kanban/README.md, kartu terkait, supabase/README.md dan panduan Next.js lokal yang relevan. Periksa git status, git remote -v, penugasan dan PR aktif. Tentukan repo utama dhrahaya/NOMENA dan remote yang boleh kamu tulis. Jika memakai fork, gunakan main terbaru dari repo utama sebagai dasar dan push ke fork milikmu. Jika memiliki akses tulis langsung, push ke branch fitur di repo utama. Gunakan feat/kontributor-fe-XXX-YYY. Jangan push ke main, force-push, mengubah remote orang lain atau menyertakan pekerjaan lokal yang tidak terkait. Gunakan worktree terpisah bila perlu.

WAJIB MEMINDAHKAN FILE KARTU DI DISK. Kerjakan satu kartu setiap kali. Perubahan pada checklist, daftar tugas internal agen atau pesan chat saja tidak mengubah status papan. Jangan menunggu semua fitur selesai untuk memindahkan kartu.

1. Sebelum implementasi, jalankan git branch --show-current, git status --short dan git ls-files -- .agents/kanban dari root worktree tugas. Cari nama file sebenarnya berdasarkan ID di ketiga folder. Pastikan hanya ada satu file per ID di disk dan Git. Jika duplikat atau hilang, laporkan konflik tanpa membuat salinan.
2. Periksa dependensi. Dependensi di luar rentang harus done di main terbaru dan tersedia di branch kerja. Dependensi dalam rentang boleh done di branch ini. Biarkan kartu yang belum siap di not-started dan sebutkan ID penghambat. Lewati kartu done atau milik orang lain. Lanjutkan kartu in-progress milikmu dari bukti terakhir tanpa mengulang commit mulai.
3. Untuk kartu siap, jalankan git mv sebelum menyentuh kode fitur. Ganti NAMA.md dengan nama lengkap termasuk ID dan slug dari langkah 1. Pertahankan nama file.
   git mv -- ".agents/kanban/not-started/NAMA.md" ".agents/kanban/in-progress/NAMA.md"
   Isi penanggung jawab, tanggal dan branch di Catatan eksekusi pada file tujuan. Kemudian jalankan
   git add -- ".agents/kanban/in-progress/NAMA.md"
   git diff --cached --name-status
   git commit -m "chore(kanban): mulai FE-NN"
   Periksa git ls-tree -r --name-only HEAD -- .agents/kanban dan pastikan ID hanya muncul di in-progress. Ganti FE-NN dengan ID aktual di semua perintah. Sebelum setiap commit pastikan staging hanya berisi perubahan tugas ini.
4. Implementasikan kartu dan jalankan seluruh pemeriksaan README serta kriteria kartu. Di file in-progress, centang hanya kriteria yang terbukti, catat perintah, skenario, hasil nyata, jenis pengujian dan hambatan. Jika ada uji wajib gagal atau belum dijalankan, pertahankan file di in-progress, commit catatan hambatan dan lanjut ke kartu independen yang siap. Jangan melewati in-progress atau mengembalikan kartu terhambat ke not-started.
5. Jika semua kriteria lulus, segera pindahkan kartu sebelum memulai kartu berikutnya.
   git mv -- ".agents/kanban/in-progress/NAMA.md" ".agents/kanban/done/NAMA.md"
   git add -- ".agents/kanban/done/NAMA.md"
   Stage juga file implementasi dan pengujian terkait secara eksplisit. Jangan gunakan git add . atau git add -A.
   git diff --cached --check
   git diff --cached --name-status
   git commit -m "feat(frontend): selesaikan FE-NN dan pindahkan kartu ke done"
   Untuk tugas verifikasi tanpa perubahan fitur, gunakan awalan chore(kanban).
6. Periksa git ls-tree -r --name-only HEAD -- .agents/kanban dan lokasi aktual di disk. Setiap ID selesai wajib hanya ada di done, tanpa salinan di folder asal. Jika git mv atau commit gagal, perbaiki penyebabnya sebelum mengklaim sukses. Jangan memindahkan .gitkeep. Ulangi langkah 1–6 sampai semua ID dalam rentang sudah diperiksa.
7. Push commit mulai dan selesai ke branch tugas sesuai aturan peran. Verifikasi remote setelah push. Sertakan di PR dan laporan akhir tabel ID | lokasi awal | lokasi akhir | SHA mulai | SHA selesai | hasil uji atau hambatan. Gunakan tanda — untuk langkah yang belum terjadi. Bandingkan riwayat commit karena diff akhir PR bisa hanya menampilkan not-started ke done. Jangan menyatakan status main sudah berubah sebelum PR digabung.

Pertahankan UI, static export /NOMENA/ dan pembatasan peran. Jangan mengubah backend, menyimpan rahasia, menambah endpoint palsu atau menguji transaksi di produksi.

Sebelum PR, periksa perubahan terhadap main terbaru, npm run build dan git diff --check.

Push branch fitur lalu buka atau perbarui PR ke dhrahaya/NOMENA dengan base main dan head branch fitur milikmu. Judul PR [FE-XXX–FE-YYY] Ringkasan fitur. Isi PR dengan daftar kartu, perubahan, cara menguji, hasil build, screenshot anonim bila UI berubah, keterbatasan dan dependensi. Gunakan draft jika belum selesai. Jika akses push atau PR tidak tersedia, simpan commit lokal dan berikan draf PR beserta kendala. Jangan merge atau deploy. Tanggapi revisi pada branch yang sama. Laporkan URL PR, commit, status per kartu dan hal yang perlu ditinjau pemilik.
```
