# FE-02 · Siapkan klien Supabase dan konfigurasi build

**Prasyarat** — FE-01

**Area terkait** — lib/, .env.example, .github/workflows/deploy.yml, package.json

Baca [panduan papan](../README.md) dan [kontrak backend](../../../supabase/README.md). Batasi perubahan pada tugas ini.

## Langkah

1. Pakai satu klien browser @supabase/supabase-js. Baca NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY secara statis. Hindari akses window saat prerender.
2. Petakan kedua GitHub Actions variables ke env langkah build, dokumentasikan nama tanpa nilai. Jangan menjalankan workflow.

## Kriteria selesai

- [ ] Konfigurasi kosong memberi pesan yang bisa ditindaklanjuti tanpa masuk ke mode demo.
- [ ] Build dengan variabel uji berhasil. Tidak ada secret server atau perubahan lockfile.
- [ ] Pemeriksaan umum pada panduan papan sudah dicatat.

## Catatan eksekusi

- Penanggung jawab dan tanggal —
- Perubahan atau hasil pemeriksaan —
- Perintah, skenario uji dan hasil —
- Hambatan atau tindak lanjut —
