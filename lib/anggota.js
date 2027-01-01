// Helper validasi dan pemetaan domain Keanggotaan (FE-06).
// Rekening dan NIP/NIK selalu diperlakukan sebagai teks agar nol di depan tidak hilang
// dan tidak pernah disimpan di cache/localStorage.

export const KATEGORI_ANGGOTA = [
  { kode: "AKTIF_PLN", label: "Aktif PLN" },
  { kode: "PENSIUNAN", label: "Pensiunan" },
  { kode: "TAD", label: "TAD" },
];

export const UNIT_DEFAULT = "PLN Semarang";

export const KOLOM_ANGGOTA = [
  "id_anggota",
  "nama_lengkap",
  "nip_nik",
  "unit_kerja",
  "kategori_anggota",
  "peran_sistem",
  "klaster_risiko",
  "aktif",
];

export const UKURAN_HALAMAN_ANGGOTA = 50;

export function labelKategori(kode) {
  const temu = KATEGORI_ANGGOTA.find((k) => k.kode === kode);
  return temu ? temu.label : kode || "—";
}

export function validasiDaftar(form = {}) {
  const email = String(form.email ?? "").trim().toLowerCase();
  const nip_nik = String(form.nip_nik ?? "").trim().toUpperCase();
  const nama = String(form.nama ?? "").trim();
  const kategori = String(form.kategori ?? "").trim();
  const unit = String(form.unit ?? "").trim();
  const rekening = String(form.rekening ?? "").trim();
  const bukti = String(form.bukti ?? "").trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Email valid yang sudah terkonfirmasi wajib diisi." };
  }
  if (!nip_nik || !/^[A-Z0-9]+$/.test(nip_nik)) {
    return { ok: false, error: "NIP/NIK harus berupa teks huruf kapital atau angka tanpa spasi." };
  }
  if (!nama) {
    return { ok: false, error: "Nama lengkap wajib diisi." };
  }
  if (!KATEGORI_ANGGOTA.some((k) => k.kode === kategori)) {
    return { ok: false, error: "Kategori harus AKTIF_PLN, PENSIUNAN, atau TAD." };
  }
  if (!unit) {
    return { ok: false, error: "Unit kerja wajib diisi." };
  }
  if (unit !== UNIT_DEFAULT) {
    return { ok: false, error: "Unit kerja harus PLN Semarang (keanggotaan tertutup)." };
  }
  if (!/^[0-9]{6,30}$/.test(rekening)) {
    return { ok: false, error: "Nomor rekening harus teks 6–30 digit angka." };
  }
  if (!bukti) {
    return { ok: false, error: "Nomor referensi bukti setoran pokok wajib diisi." };
  }

  return {
    ok: true,
    payload: { email, nip_nik, nama, kategori, unit, rekening, bukti },
  };
}

export function validasiProfil(form = {}) {
  const id_anggota = String(form.id_anggota ?? "").trim();
  const nama = String(form.nama ?? "").trim();
  const kategori = String(form.kategori ?? "").trim();
  const unit = String(form.unit ?? "").trim();

  if (!id_anggota) {
    return { ok: false, error: "ID anggota tidak valid." };
  }
  if (!nama) {
    return { ok: false, error: "Nama lengkap wajib diisi." };
  }
  if (!KATEGORI_ANGGOTA.some((k) => k.kode === kategori)) {
    return { ok: false, error: "Kategori harus AKTIF_PLN, PENSIUNAN, atau TAD." };
  }
  if (!unit) {
    return { ok: false, error: "Unit kerja wajib diisi." };
  }
  if (unit !== UNIT_DEFAULT) {
    return { ok: false, error: "Unit kerja harus PLN Semarang (keanggotaan tertutup)." };
  }

  return {
    ok: true,
    payload: { id_anggota, nama, kategori, unit },
  };
}

export function muatDaftarAnggota(klienApi, halaman = 0, ukuran = UKURAN_HALAMAN_ANGGOTA) {
  const dari = Math.max(0, halaman) * ukuran;
  const sampai = dari + ukuran - 1;
  return klienApi.baca("anggota", KOLOM_ANGGOTA, {
    dari,
    sampai,
    urut: "id_anggota",
    naik: true,
  });
}
