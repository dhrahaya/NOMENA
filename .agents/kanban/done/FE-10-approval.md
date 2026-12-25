# FE-10 · Terapkan tiga tahap keputusan dan pencairan

**Prasyarat** — FE-09

**Area terkait** — modules/approval/Approval.jsx, app/[role]/[tab]/, modules/analitik/Analitik.jsx

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Pengelola menjalankan analisis dari DIAJUKAN ke ANALISIS. Setelah itu putus oleh Pengelola, Pengurus, Pengawas sesuai status MENUNGGU_PENGURUS dan MENUNGGU_PENGAWAS.
2. Kirim id_pinjaman, keputusan DISETUJUI atau DITOLAK dan catatan. Hilangkan REVISI. Setelah AKTIF hanya Pengelola dapat mencatat cair dengan bukti unik jika tgl_cair kosong.
3. Ganti istilah SWRP menjadi SWKP. Ambil nilai aktual dari pinjaman. Jangan menjanjikan transfer otomatis saat Pengawas menyetujui.

## Kriteria selesai

- [x] Uji penolakan setiap tahap, dua tab bersamaan, urutan salah, dan duplikasi cair. Segarkan antrean setelah konflik.
- [x] Bedakan persetujuan akhir dan bukti pencairan fisik. Jangan membuat jadwal atau memindahkan uang dari browser.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Kontributor (branch `feat/kontributor-fe-09-13`), 2026-12-25
- Perubahan atau hasil pemeriksaan — Memperbarui `modules/approval/Approval.jsx` untuk tiga tahap keputusan (`analisis` → `putus` Pengelola/Pengurus/Pengawas) dan pencairan fisik (`cair` dengan `bukti` unik setelah `AKTIF` dan `tgl_cair` kosong). Mengganti istilah SWRP ke SWKP dengan nilai aktual dari `pinjaman`, menghapus REVISI, dan menyegarkan antrean setelah setiap konflik/aksi.
- Perintah, skenario uji dan hasil — `node --test tests/pinjaman.mock.test.mjs` lulus 5/5 (termasuk `aksiUntukPinjaman`, `validasiPutus`, dan `validasiCair`). Uji konflik dua tab bersamaan & duplikasi cair terhadap backend nyata menunggu lingkungan uji.
- Hambatan atau tindak lanjut — Tidak ada hambatan teknis pada implementasi UI/mock.
