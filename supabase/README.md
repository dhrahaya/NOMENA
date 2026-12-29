# NOMENA · Supabase

Target `lhcvcouzkybpmmbrsrdm` di organisasi `nierpcyjtihwfbgjbuxg`. Dua migrasi pertama menyalin riwayat proyek. Dua berikutnya menambahkan implementasi G1 dan G2. Jangan jalankan ulang migrasi yang sudah terpasang. Jangan reset proyek bersama.

## Aktivasi awal

1. Gunakan Supabase Auth email/password dengan konfirmasi email. Set Site URL, redirect reset password dan SMTP sesuai domain frontend sebelum peluncuran. Pendaftaran Auth sendiri tidak memberikan akses koperasi. Gunakan signUp, signInWithPassword, resetPasswordForEmail, updateUser dan signOut dari supabase-js. Jabatan administrator organisasi berbeda dari peran bisnis.
2. Setelah email para petugas terkonfirmasi, administrator database memeriksa identitas dan menjalankan pola berikut di SQL Editor untuk setiap petugas dengan data asli. Ganti semua contoh. Peran yang tersedia PENGELOLA, PENGURUS, PENGAWAS. Gunakan tiga orang berbeda. Unit awal hanya PLN Semarang. Admin dapat menambahkan nama unit Semarang yang disahkan ke private.unit_pln.

```sql
select private.petugas_baru('petugas@example.invalid','NIP01','Nama Petugas','PENGELOLA','PLN Semarang','AKTIF_PLN');
```

3. Pengurus memanggil tarif per tenor menggunakan PerSus sebenarnya. Persentase berupa pecahan. Jasa default 12/24/36/48 bulan masing-masing 0.10/0.12/0.16/0.24. SWKP wajib diisi sesuai keputusan koperasi. Perubahan membuat versi baru. Simulasi menolak tenor tanpa tarif aktif.
4. Pengelola memverifikasi calon anggota, bukti setoran dan kepemilikan email secara manual. Aksi daftar menghubungkan email Auth terkonfirmasi dan mencatat Rp25.000. Bukti berupa nomor referensi unik, bukan unggahan berkas.

## Kontrak frontend

Gunakan URL https://lhcvcouzkybpmmbrsrdm.supabase.co dan publishable key dari Connect. Jangan pakai kunci service_role di browser. Setelah login, kirim POST JSON melalui SDK.

```js
const call = (aksi, data = {}) => supabase.functions.invoke("nomena", { body: { aksi, ...data } })
const { data: saya, error } = await call("saya")
const { data: hitung } = await call("simulasi", { plafon: 12000000, tenor: 12 })
// Setelah anggota menyetujui simulasi, buat satu request_id per tiket dan gunakan kembali saat retry.
const tiket = await call("ajukan", { plafon: 12000000, tenor: 12, id_aturan: hitung.id_aturan,
  metode: "TRANSFER", tujuan: "Renovasi", request_id: crypto.randomUUID() })
const file = new FormData()
file.append("file", berkas)
const rekap = await supabase.functions.invoke("nomena", { body: file })
```

| Aksi | Peran | Parameter selain aksi |
|---|---|---|
| saya | Semua aktif | Tanpa parameter |
| daftar | Pengelola | email, nip_nik (teks kapital/angka), nama, unit, kategori AKTIF_PLN/PENSIUNAN/TAD, rekening (teks 6–30 digit), bukti |
| profil | Pengelola | id_anggota, nama/unit/kategori |
| tanggal | Anggota | tanggal 1–28, default 25. Terkunci saat ada tiket berjalan |
| setor, tarik | Pengelola | id_anggota, jenis, nominal positif, bukti unik. Setor manual SUKARELA/KHUSUS. Tarik POKOK/WAJIB setelah keluar per setoran utuh, SWKP setelah seluruh kredit lunas |
| keluar | Pengelola | id_anggota tanpa kredit terbuka. Menonaktifkan akses bisnis |
| tarif | Pengurus | nomor, tenor, swkp, jasa opsional |
| simulasi, ajukan | Anggota | Lihat contoh. Metode TUNAI/TRANSFER ke rekening terdaftar |
| analisis | Pengelola | id_pinjaman |
| putus | Pengelola lalu Pengurus lalu Pengawas | id_pinjaman, keputusan DISETUJUI/DITOLAK, catatan opsional |
| cair | Pengelola | id_pinjaman, bukti unik pencairan fisik. Tidak mengirim uang |
| tagihan | Pengelola | periode YYYY-MM-01, tanggal opsional, format xlsx/csv. Unduhan berisi rekening, lindungi berkas |
| impor | Pengelola | multipart file atau rows berupa array objek. Koreksi anomali memakai id_mutasi, alasan, rows berisi satu objek identitas dan periode, mempertahankan nilai dan tanggal asli |
| dashboard | Ketiga petugas | mulai, akhir YYYY-MM-DD maksimal 366 hari, default triwulan berjalan. JSON atau format pdf/xlsx/csv |
| klaster | Pengelola | Tanpa parameter |

Akses baca memakai select dengan RLS dan pagination `.range(0,49)`, urutkan berdasarkan primary key. Tabel anggota wajib memilih kolom eksplisit misalnya id_anggota,nama_lengkap,nip_nik,peran_sistem,aktif. Tabel lain simpanan, pinjaman, approval_pinjaman, angsuran, aturan_jasa_persus, notifikasi, mutasi_bank, audit_log, klaster_hasil, klaster_riwayat. Empat terakhir hanya petugas. Saldo per jenis adalah jumlah nominal × arah. Slip ada di pinjaman. Segarkan data setelah transaksi. RLS menyembunyikan baris asing, API Edge menolak akses tanpa sesi (401), lintas peran (403), duplikat (409), input salah (400). Gateway verify_jwt dimatikan karena handler memverifikasi Bearer langsung melalui Auth /user sebelum RPC. RPC hanya untuk service_role.

## Rekonsiliasi

CSV UTF-8 koma atau XLSX satu sheet, maksimal 2 MB dan 1.000 baris. Gunakan sel teks untuk ID dan rekening. Tanggal ISO, tanpa pemisah ribuan. referensi bank wajib unik lintas file. Identitas minimal nip_nik atau rekening. Jangan taruh nomor rekening dalam keterangan. periode opsional menentukan bulan tagihan, default bulan transaksi.

```csv
referensi,tanggal,nip_nik,keterangan,nominal,periode
BANK-001,2026-12-25,ABC123,Auto debit,1300000,2026-12-01
```

G1 PSPEC 2.2 dan G2 STM-01 memakai akumulasi plafon aktif termasuk menunggak. Batas Rp30 juta hanya flag. Cicilan pertama bulan berikutnya setelah persetujuan akhir. Pembulatan dikoreksi di cicilan terakhir. SWKP dipotong saat aktivasi, kas keluar ketika cair dikonfirmasi. Kas dihitung dari transaksi tercatat tanpa saldo awal. NPL selalu posisi sekarang. Tagihan berisi wajib Rp200.000 dan seluruh cicilan belum lunas bulan tersebut. Selisih dan identitas tak dikenal dipisahkan tanpa membukukan pembayaran. Duplikat referensi atau baris rusak membatalkan batch. Koreksi yang didukung hanya pencocokan ulang anomali, bukan pembalikan transaksi lunas.

Cron WIB mengevaluasi tunggakan 00.05 setiap hari, menyimpan snapshot tagihan tanggal 25 pukul 05.00 dan menghitung klaster tanggal 26 pukul 01.10. Ekspor menghitung ulang saldo terkini. Notifikasi dalam aplikasi tersedia setelah commit. Tidak ada pengiriman eksternal otomatis. K-Means (migrasi `20261229100000_klaster_v2.sql`) memakai rasio telat dan frekuensi kredit enam bulan serta saldo sukarela dengan scaling `log1p` (tahan outlier), minimal tiga anggota dengan histori enam bulan, serta guardrail absolut (rasio telat 0% tidak dicap `TINGGI`; rasio telat >= 50% minimal `TINGGI`; rasio telat 0% dan kredit baru 0 menjadi `RENDAH`). Rincian fitur disimpan di `klaster_hasil` dan snapshot bulanan di `klaster_riwayat` (baca khusus petugas via RLS). Hasil bersifat informatif, tidak memutuskan kredit.

## Operasi dan uji

- Vault nomena_v1 melindungi kunci rekening. Jangan hapus atau ganti tanpa enkripsi ulang. AES-256-GCM memakai NIP sebagai AAD, pencarian memakai HMAC. Jangan mengubah NIP secara langsung.
- Auth dikelola Supabase. Parameter Argon2id, JWT 30 detik dan TLS 1.3 eksklusif dari G1 belum dipenuhi atau diverifikasi. config.jsonc adalah konfigurasi lokal, tidak mengubah Auth cloud.
- Jalankan tests/workflow.sql hanya di database uji kosong setelah migrasi. Transaksi di-rollback, sequence PostgreSQL tetap dapat bertambah. Uji Deno dari root repo dengan `deno test --node-modules-dir=none --allow-read --allow-env supabase/tests/import_test.js`. Uji berkas dan AES memakai mock Auth/RPC.
- Sebelum produksi uji end-to-end dengan empat akun berbeda, konfirmasi tarif SWKP, format bank dan daftar unit. Verifikasi backup, rotasi kunci, batas unggah dan latensi jaringan. Frontend berada di luar cakupan.
