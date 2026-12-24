# FE-02 · Siapkan klien Supabase dan konfigurasi build

**Prasyarat** — FE-01

**Area terkait** — lib/, .env.example, .github/workflows/deploy.yml, package.json

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Pakai satu klien browser @supabase/supabase-js. Baca NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY secara statis. Hindari akses window saat prerender.
2. Petakan kedua GitHub Actions variables ke env langkah build, dokumentasikan nama tanpa nilai. Jangan menjalankan workflow.

## Kriteria selesai

- [x] Konfigurasi kosong memberi pesan yang bisa ditindaklanjuti tanpa masuk ke mode demo.
- [x] Build dengan variabel uji berhasil. Tidak ada secret server atau perubahan lockfile.
- [x] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal — Pemilik repo: syahdan-itt, 2026-12-24
- Perubahan atau hasil pemeriksaan —
  - `lib/supabase.js` (baru): satu klien browser `@supabase/supabase-js` via `createClient`. `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dibaca **statis** (referensi literal `process.env.NEXT_PUBLIC_*` sehingga ter-inline saat build). Mengekspor `supabase` (klien tunggal atau `null`), `supabaseSiap`, `SUPABASE_VARS`, `pesanKonfigurasi`, dan `wajibSupabase()`. Tidak menyentuh `window` saat impor; sesi hanya dipakai dari `useEffect` (lihat lib/store.jsx pada FE-04).
  - `.github/workflows/deploy.yml`: langkah `Build static export` diberi `env:` yang memetakan `${{ vars.NEXT_PUBLIC_SUPABASE_URL }}` dan `${{ vars.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }}`. Workflow **tidak dijalankan** (tanpa push/dispatch).
  - `.env.example`: menyimpan/mendokumentasikan hanya **nama** variabel (tanpa nilai asli) + cara pengisian lokal (.env.local) dan CI (Actions Variables).
- Perintah, skenario uji dan hasil —
  - Konfigurasi kosong: `node --input-type=module -e "import('./lib/supabase.js')..."` → `siap=false`, `client=false`, `pesan` terisi: "Konfigurasi Supabase belum lengkap. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY sebagai variabel build (...) lalu build ulang." → klien `null`, **tidak ada fallback ke mode demo**.
  - Dengan variabel uji (`https://test.supabase.co`, `sb_publishable_test_123`): `siap=true`, `client=true`.
  - `npm run build` dengan variabel uji → lulus (27 halaman). `npm run build` tanpa variabel → lulus juga (klien `null`, aplikasi tetap dikompilasi tanpa mode demo).
  - `package.json`/`package-lock.json` tidak berubah (paket Supabase sudah terpasang; `npm install` tidak dijalankan). Tidak ada secret server (service_role) yang ditambahkan; hanya publishable/anon.
- Hambatan atau tindak lanjut — Penonjolan `pesanKonfigurasi` di layar login (UI) diimplementasikan pada FE-04 saat store/sesi dihubungkan. Inlining nilai ke bundel klien baru terbukti setelah ada konsumen (FE-03/FE-04). Kendala lingkungan: peringatan `MODULE_TYPELESS_PACKAGE_JSON` hanya muncul pada `node -e` (repo tanpa `"type":"module"`), tidak berpengaruh pada Next.js.
