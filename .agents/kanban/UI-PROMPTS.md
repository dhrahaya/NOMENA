# Sprint UI NOMENA · Owner dan Contributor

Salin blok sesuai peran. Ganti XX dan YY dengan angka dua digit dari satu baris. Contoh UI-01 sampai UI-01 memakai XX=01 dan YY=01. Tunggu PR prasyarat masuk ke main sebelum memulai tahap berikutnya.

| Tahap | Pelaksana | Rentang | Branch | Fokus |
|---|---|---|---|---|
| 1 | Owner | UI-01 | feat/owner-ui-01-01 | Fondasi visual, Shell dan navigasi empat peran |
| 2A | Contributor | UI-02–04 | feat/contributor-ui-02-04 | Masuk, registrasi dan seluruh layar Anggota |
| 2B | Owner | UI-05–07 | feat/owner-ui-05-07 | Dashboard staf, keanggotaan, keputusan dan bank |
| 3 | Contributor | UI-08–09 | feat/contributor-ui-08-09 | Klaster, menu lainnya, PerSus, laporan dan audit |
| 4 | Owner | UI-10 | feat/owner-ui-10-10 | QA semua frame dan regresi lintas peran |

2A dan 2B dapat berjalan paralel sesudah UI-01. Pada tahap 2, Owner menangani perubahan bersama pada Shell dan navigasi. Contributor menjaga perubahan di modul Auth dan Anggota. Tunggu 2B sebelum tahap 3 agar perubahan Analitik.jsx tidak bertabrakan. Tahap 4 menunggu UI-01 sampai UI-09 selesai di main. Pembagian ini menghasilkan lima kartu per orang.

Lihat [pemetaan frame dan dependensi](README.md#revisi-uiux-dari-figma). Gunakan PR untuk persetujuan manusia. Lokasi kartu di main baru berubah setelah merge.

## Prompt Owner

```text
Kamu agen Owner dhrahaya/NOMENA. Eksekusi UI-XX sampai UI-YY inklusif di feat/owner-ui-XX-YY. Pilih hanya rentang yang ditugaskan, yaitu 01–01, 05–07 atau 10–10. Push ke remote repo utama setelah memeriksa URL. Review PR Contributor tanpa mengambil alih kartunya.

Untuk UI-01, dokumentasikan token dan varian komponen yang dipakai tim. Untuk UI-05–07, periksa pemisahan antrean dan detail setiap tahap serta bukti pencairan. Untuk UI-10, buat matriks frame × rute × peran × hasil, tautkan bukti dan cek regresi seluruh NAV setelah PR fitur digabung. Jangan luluskan QA jika ada frame wajib belum terverifikasi.

ATURAN EKSEKUSI WAJIB

Baca AGENTS.md, .agents/kanban/README.md, .agents/kanban/UI-PROMPTS.md, kartu dalam rentang dan supabase/README.md. Mode ini mengizinkan seluruh rentang yang ditugaskan dan push branch fitur. Abaikan contoh prompt lokal satu kartu. Periksa git status --short, git worktree list, git remote -v serta PR aktif. Fetch main resmi terbaru. Jika branch tugas sudah ada, lanjutkan pada worktree yang sesuai. Jika belum, buat dari main resmi. Jangan reset, stash atau menyertakan perubahan milik orang lain.

1. Periksa desain langsung sebelum mulai
- Design System https://www.figma.com/design/qRMQA8iK7NSdPvV2517euO/NOMENA---WEBSITE-DESIGN?node-id=3-5
- Mobile Member App https://www.figma.com/design/qRMQA8iK7NSdPvV2517euO/NOMENA---WEBSITE-DESIGN?node-id=9-2
- Buka layer sesuai indeks kartu, termasuk detail di dalam tab. Catat nama frame, node atau tautan, ukuran, warna, tipografi, jarak, radius, ikon, hierarki dan interaksi yang terlihat. Gunakan komponen UI-01. Jika frame tidak terbaca, minta akses atau ekspor dari tim. Jangan menebak desain atau mengklaim telah mencocokkannya. Pertahankan fitur tanpa frame dan catat selisih untuk review.

2. Ambil satu kartu siap
- Cari ID aktual di ketiga folder .agents/kanban. Periksa disk dan git ls-files -- .agents/kanban. Hanya boleh ada satu file per ID. Lewati done dan kartu milik orang lain. Periksa prasyarat dan urutan merge. Jika belum siap, biarkan di not-started. Lanjutkan in-progress milikmu tanpa mengulang commit mulai.
- Ganti FILE.md dengan nama asli dan UI-NN dengan ID aktual. Sebelum menyentuh kode, jalankan dari root repo
  git mv -- ".agents/kanban/not-started/FILE.md" ".agents/kanban/in-progress/FILE.md"
- Isi pelaksana, tanggal, branch dan acuan frame di file tujuan. Stage hanya kartu ini, lalu jalankan
  git add -- ".agents/kanban/in-progress/FILE.md"
  git diff --cached --name-status
  git commit -m "chore(kanban): mulai UI-NN"
  git ls-tree -r --name-only HEAD -- .agents/kanban
- Pastikan ID hanya berada di in-progress. Push commit mulai ke branch tugas agar rekan dapat melihat klaim. Gunakan satu draft PR untuk rentang ini bila belum ada. Jika git mv atau commit gagal, selesaikan kendalanya dahulu.

3. Implementasikan dan buktikan hasil
- Ikuti frame Figma untuk tampilan. Pertahankan kontrak Supabase, Auth, RLS, pemisahan peran dan perhitungan bisnis. Jangan hardcode angka Figma, memakai screenshot sebagai UI, mengubah backend, menyimpan rahasia atau bertransaksi di produksi. Pertahankan static export, basePath /NOMENA/ dan deep link.
- Uji pada dimensi frame dan 360×800 dengan data sintetis. Bandingkan tampilan browser dengan Figma berdampingan. Periksa navigasi, fokus, kontras, teks panjang, layar kosong, loading, error dan aksi sesuai peran. Perbaiki perbedaan visual yang ditemukan. Catat alasan untuk setiap selisih yang dipertahankan.
- Jalankan node --test tests/*.mock.test.mjs, npm run build dan git diff --check. Catat perintah dan hasil aktual, pisahkan mock dari integrasi lokal. Lampirkan tangkapan layar anonim sebelum dan sesudah di PR per frame. Jangan mempublikasikan aset desain privat.
- Bila terhambat setelah mulai, catat penyebab dan langkah lanjut di in-progress, commit dan push catatan, pertahankan draft. Jangan mencentang uji yang belum dijalankan. Lanjutkan kartu independen dalam rentang.

4. Tutup setiap kartu segera setelah lulus
- Centang seluruh kriteria yang sudah terbukti dan tulis bukti di kartu. Pindahkan file secara fisik sebelum mulai kartu berikutnya
  git mv -- ".agents/kanban/in-progress/FILE.md" ".agents/kanban/done/FILE.md"
  git add -- ".agents/kanban/done/FILE.md"
- Stage file implementasi dan tes terkait dengan path eksplisit. Hindari git add . dan git add -A. Periksa staging agar perubahan lain tidak ikut.
  git diff --cached --name-status
  git diff --cached --check
  git commit -m "feat(ui): selesaikan UI-NN dan pindahkan ke done"
  git ls-tree -r --name-only HEAD -- .agents/kanban
- Pastikan satu file ID tersebut di done, tidak ada salinan pada folder lama. Jangan memindahkan .gitkeep. Push ke branch yang sama. Ulangi untuk setiap ID di rentang. Status chat atau checklist saja tidak cukup.

5. Serahkan PR
- Gunakan git push -u REMOTE BRANCH dengan nama remote dan branch yang sudah diverifikasi. Base dhrahaya/NOMENA:main. Satu PR per rentang, perbarui PR yang sudah ada. Tandai ready for review hanya setelah seluruh kartu rentang lulus. Jangan push ke main, force-push, merge atau deploy.
- Periksa SHA remote terhadap git rev-parse HEAD. Laporkan URL PR, branch, ID, path awal dan akhir, SHA mulai dan selesai, frame, bukti visual, hasil tes serta hambatan. Jika akses GitHub gagal, simpan commit dan draf PR serta laporkan kendala sebenarnya.
```

## Prompt Contributor

```text
Kamu agen Contributor dhrahaya/NOMENA. Eksekusi UI-XX sampai UI-YY inklusif di feat/contributor-ui-XX-YY. Pilih hanya rentang 02–04 atau 08–09 sesuai penugasan. Jika menggunakan fork, ambil dasar dari main repo resmi, push ke fork dan buat PR dengan head akunmu:branch. Jika memiliki akses tulis, gunakan branch fitur di repo utama. Tanggapi revisi di PR yang sama.

Untuk UI-02–04, periksa Group 11 dan urutan Anggota 01–07, termasuk status tiket dan jatuh tempo. Untuk UI-08–09, gunakan dashboard yang sudah digabung dari UI-05, pastikan Jejak audit mudah ditemukan dan kontrol edit tidak muncul pada laporan Pengawas. Koordinasikan kebutuhan komponen bersama dengan Owner.

ATURAN EKSEKUSI WAJIB

Baca AGENTS.md, .agents/kanban/README.md, .agents/kanban/UI-PROMPTS.md, kartu dalam rentang dan supabase/README.md. Mode ini mengizinkan seluruh rentang yang ditugaskan dan push branch fitur. Abaikan contoh prompt lokal satu kartu. Periksa git status --short, git worktree list, git remote -v serta PR aktif. Fetch main resmi terbaru. Jika branch tugas sudah ada, lanjutkan pada worktree yang sesuai. Jika belum, buat dari main resmi. Jangan reset, stash atau menyertakan perubahan milik orang lain.

1. Periksa desain langsung sebelum mulai
- Design System https://www.figma.com/design/qRMQA8iK7NSdPvV2517euO/NOMENA---WEBSITE-DESIGN?node-id=3-5
- Mobile Member App https://www.figma.com/design/qRMQA8iK7NSdPvV2517euO/NOMENA---WEBSITE-DESIGN?node-id=9-2
- Buka layer sesuai indeks kartu, termasuk detail di dalam tab. Catat nama frame, node atau tautan, ukuran, warna, tipografi, jarak, radius, ikon, hierarki dan interaksi yang terlihat. Gunakan komponen UI-01. Jika frame tidak terbaca, minta akses atau ekspor dari tim. Jangan menebak desain atau mengklaim telah mencocokkannya. Pertahankan fitur tanpa frame dan catat selisih untuk review.

2. Ambil satu kartu siap
- Cari ID aktual di ketiga folder .agents/kanban. Periksa disk dan git ls-files -- .agents/kanban. Hanya boleh ada satu file per ID. Lewati done dan kartu milik orang lain. Periksa prasyarat dan urutan merge. Jika belum siap, biarkan di not-started. Lanjutkan in-progress milikmu tanpa mengulang commit mulai.
- Ganti FILE.md dengan nama asli dan UI-NN dengan ID aktual. Sebelum menyentuh kode, jalankan dari root repo
  git mv -- ".agents/kanban/not-started/FILE.md" ".agents/kanban/in-progress/FILE.md"
- Isi pelaksana, tanggal, branch dan acuan frame di file tujuan. Stage hanya kartu ini, lalu jalankan
  git add -- ".agents/kanban/in-progress/FILE.md"
  git diff --cached --name-status
  git commit -m "chore(kanban): mulai UI-NN"
  git ls-tree -r --name-only HEAD -- .agents/kanban
- Pastikan ID hanya berada di in-progress. Push commit mulai ke branch tugas agar rekan dapat melihat klaim. Gunakan satu draft PR untuk rentang ini bila belum ada. Jika git mv atau commit gagal, selesaikan kendalanya dahulu.

3. Implementasikan dan buktikan hasil
- Ikuti frame Figma untuk tampilan. Pertahankan kontrak Supabase, Auth, RLS, pemisahan peran dan perhitungan bisnis. Jangan hardcode angka Figma, memakai screenshot sebagai UI, mengubah backend, menyimpan rahasia atau bertransaksi di produksi. Pertahankan static export, basePath /NOMENA/ dan deep link.
- Uji pada dimensi frame dan 360×800 dengan data sintetis. Bandingkan tampilan browser dengan Figma berdampingan. Periksa navigasi, fokus, kontras, teks panjang, layar kosong, loading, error dan aksi sesuai peran. Perbaiki perbedaan visual yang ditemukan. Catat alasan untuk setiap selisih yang dipertahankan.
- Jalankan node --test tests/*.mock.test.mjs, npm run build dan git diff --check. Catat perintah dan hasil aktual, pisahkan mock dari integrasi lokal. Lampirkan tangkapan layar anonim sebelum dan sesudah di PR per frame. Jangan mempublikasikan aset desain privat.
- Bila terhambat setelah mulai, catat penyebab dan langkah lanjut di in-progress, commit dan push catatan, pertahankan draft. Jangan mencentang uji yang belum dijalankan. Lanjutkan kartu independen dalam rentang.

4. Tutup setiap kartu segera setelah lulus
- Centang seluruh kriteria yang sudah terbukti dan tulis bukti di kartu. Pindahkan file secara fisik sebelum mulai kartu berikutnya
  git mv -- ".agents/kanban/in-progress/FILE.md" ".agents/kanban/done/FILE.md"
  git add -- ".agents/kanban/done/FILE.md"
- Stage file implementasi dan tes terkait dengan path eksplisit. Hindari git add . dan git add -A. Periksa staging agar perubahan lain tidak ikut.
  git diff --cached --name-status
  git diff --cached --check
  git commit -m "feat(ui): selesaikan UI-NN dan pindahkan ke done"
  git ls-tree -r --name-only HEAD -- .agents/kanban
- Pastikan satu file ID tersebut di done, tidak ada salinan pada folder lama. Jangan memindahkan .gitkeep. Push ke branch yang sama. Ulangi untuk setiap ID di rentang. Status chat atau checklist saja tidak cukup.

5. Serahkan PR
- Gunakan git push -u REMOTE BRANCH dengan nama remote dan branch yang sudah diverifikasi. Base dhrahaya/NOMENA:main. Satu PR per rentang, perbarui PR yang sudah ada. Tandai ready for review hanya setelah seluruh kartu rentang lulus. Jangan push ke main, force-push, merge atau deploy.
- Periksa SHA remote terhadap git rev-parse HEAD. Laporkan URL PR, branch, ID, path awal dan akhir, SHA mulai dan selesai, frame, bukti visual, hasil tes serta hambatan. Jika akses GitHub gagal, simpan commit dan draf PR serta laporkan kendala sebenarnya.
```
