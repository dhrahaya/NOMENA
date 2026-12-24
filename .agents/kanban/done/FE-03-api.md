# FE-03 · Buat lapisan baca dan pemanggilan Edge

**Prasyarat** — FE-02

**Area terkait** — lib/, supabase/README.md, supabase/functions/nomena/index.js

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Sediakan fungsi JSON untuk invoke("nomena") dengan body {aksi,...payload}, jalur FormData dan unduhan. Baca error dari context tanpa mengekspos isi sensitif.
2. Gunakan select kolom eksplisit dan urutan stabil dengan range inklusif. Pisahkan hasil kosong, gagal, loading serta batal. Jangan retry otomatis transaksi.

## Kriteria selesai

- [x] Uji respons 400, 401, 403, 409, 503 dan offline menggunakan mock. Pastikan error tidak berubah menjadi sukses.
- [x] Uji CSV sebagai teks, XLSX/PDF sebagai berkas, dan dua halaman data tanpa duplikasi.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Pemilik repo: syahdan-itt, 2026-12-24
- Perubahan atau hasil pemeriksaan —
  - `lib/api.js` (baru):
    - `buatApi(client)` → `panggil` (JSON `{aksi, ...payload}`), `unggah` (FormData), `unduh` (unduhan), `baca` (RLS). Instance default `api` memakai klien `lib/supabase.js`.
    - `ApiError` menyimpan `status` + `jenis`. `jadikanApiError` mengambil pesan dari `error.context` (Response untuk `FunctionsHttpError`/`FunctionsRelayError`) dan **hanya** field teks `error`; isi respons lain (mis. detail/token) tidak pernah dikembalikan. Ada fallback pesan per status (401/403/409/413/503) dan pesan jaringan untuk `FunctionsFetchError`.
    - `baca(tabel, kolom, { dari, sampai, urut, naik })`: kolom **wajib eksplisit** (`kolom[]` → `join(",")`), `order` pada kolom kunci (stabil, default kolom pertama), `range(dari, sampai)` **inklusif**; default 0–49.
    - `siapkanUnduhan`/`simpanUnduhan`: menormalkan Blob (xlsx/pdf) vs teks (csv) dan memicu unduhan di browser (aman saat SSR).
    - `useBaca(muat, deps)`: keadaan terpisah `idle | memuat | kosong | gagal | sukses`; flag batal mencegah hasil lama menimpa hasil baru dan mencegah setState setelah unmount.
    - Tidak ada retry otomatis untuk transaksi.
  - `tests/api.mock.test.mjs` (baru): 17 uji mock memakai `node:test`, tanpa jaringan/proyek nyata.
- Perintah, skenario uji dan hasil —
  - `node --test tests/api.mock.test.mjs` → **17 pass / 0 fail**.
  - 400/401/403/409/503: `panggil` menolak dengan `ApiError` (status & pesan server benar) — error **tidak** berubah menjadi sukses.
  - Offline (`FunctionsFetchError`) → `ApiError` status 0, pesan jaringan.
  - Context memuat field sensitif (`detail` rekening, `token`) → hanya `error:"Akses ditolak"` yang tampil, tidak bocor.
  - Transaksi gagal 503 → `functions.invoke` dipanggil **tepat 1x** (tanpa retry).
  - CSV → string; XLSX → `Blob` dan diteruskan apa adanya oleh `siapkanUnduhan`.
  - `baca`: `select` = `id_anggota,nama_lengkap`, `order` `id_anggota` asc, `range` `[[0,49]]`; dua halaman `[[0,49],[50,99]]` → 100 baris, 100 unik (tanpa duplikasi).
  - Kolom kosong → `ApiError`; hasil kosong → `[]`.
  - `npm run build` (dengan variabel uji) → lulus 27 halaman; `git diff --check` bersih.
- Hambatan atau tindak lanjut — Pemakaian nyata jalur unduhan (`tagihan`/`dashboard`) dan hook `useBaca` menyusul pada kartu terkait (FE-12/FE-14). Bukti di sini memakai **mock SDK**, bukan proyek produksi, sesuai batas papan.
