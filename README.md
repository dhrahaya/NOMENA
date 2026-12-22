# NOMENA (Next.js + Tailwind, PWA)
Jalankan: `npm install` lalu `npm run dev` (http://localhost:3000)

Akun demo (kata sandi `demo123`): anggota `sari`; staf `pengelola`, `pengurus`, `pengawas` (login di /staf).

Struktur mengikuti CMP-01:
- modules/auth: login, pendaftaran, verifikasi anggota (Modul Auth & RBAC)
- modules/simpan-pinjam: layar Anggota (Modul Core Simpan Pinjam)
- modules/approval: Analisis, Persetujuan, Validasi (Modul Approval Workflow)
- modules/rekonsiliasi: Mutasi, Tagihan (Modul Rekonsiliasi & Tagihan)
- modules/analitik: Kas, Laporan, NPL, Audit, Tarif (Modul Analitik & Audit)
- lib/store.jsx: data sementara di localStorage. Ganti action-nya dengan API Laravel + JWT (HTTPS).
