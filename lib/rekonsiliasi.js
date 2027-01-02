// Helper ekspor auto-debit (FE-12) dan impor/koreksi mutasi bank (FE-13).

export const FORMAT_TAGIHAN = ["xlsx", "csv"];
export const MAKS_UKURAN_MUTASI_BYTE = 2000000; // 2 MB
export const CONTOH_HEADER_MUTASI = "referensi,tanggal,nip_nik,keterangan,nominal,periode";

export const STATUS_MUTASI = ["COCOK", "ANOMALI_SELISIH", "BELUM_TERIDENTIFIKASI"];

export const KOLOM_MUTASI_BANK = [
  "id_mutasi",
  "referensi",
  "tanggal:tgl_transaksi",
  "nominal:nominal_mutasi",
  "periode",
  "status:status_rekonsiliasi",
  "alasan_koreksi",
];

// Muat seluruh halaman agar hitungan COCOK/selisih tidak terpotong di 100 baris.
export async function muatSemuaMutasi(klienApi, ukuran = 100) {
  const hasil = [];
  for (let dari = 0; ; dari += ukuran) {
    const halaman = await klienApi.baca("mutasi_bank", KOLOM_MUTASI_BANK,
      { dari, sampai: dari + ukuran - 1, urut: "id_mutasi", naik: false });
    hasil.push(...halaman);
    if (halaman.length < ukuran) return hasil;
  }
}

// Bentuk periode YYYY-MM-01 tanpa pergeseran zona waktu.
export function periodeBulanIni(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function validasiTagihan({ periode, tanggal = 25, format = "xlsx" } = {}) {
  const p = String(periode ?? "").trim();
  const t = Number(tanggal);
  const f = String(format ?? "").trim().toLowerCase();

  if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(p)) {
    return { ok: false, error: "Periode wajib berformat YYYY-MM-01." };
  }
  if (!Number.isInteger(t) || t < 1 || t > 28) {
    return { ok: false, error: "Tanggal jatuh tempo harus bilangan bulat 1–28." };
  }
  if (!FORMAT_TAGIHAN.includes(f)) {
    return { ok: false, error: "Format harus xlsx atau csv." };
  }
  return { ok: true, payload: { periode: p, tanggal: t, format: f } };
}

export function namaBerkasTagihan({ periode, tanggal, format }) {
  const t = String(tanggal).padStart(2, "0");
  return `tagihan-autodebit-${periode}-tgl-${t}.${format}`;
}

export function validasiBerkasMutasi(file) {
  if (!file) return { ok: false, error: "Pilih berkas CSV atau XLSX terlebih dahulu." };
  const nama = String(file.name || "").toLowerCase();
  if (!nama.endsWith(".csv") && !nama.endsWith(".xlsx")) {
    return { ok: false, error: "Hanya berkas CSV UTF-8 atau XLSX satu sheet yang didukung." };
  }
  if (typeof file.size === "number" && file.size > MAKS_UKURAN_MUTASI_BYTE) {
    return { ok: false, error: "Ukuran berkas melebihi batas maksimal 2 MB." };
  }
  return { ok: true };
}

export function validasiKoreksiMutasi({ id_mutasi, status, alasan, nip_nik, rekening, periode } = {}) {
  if (status === "COCOK") {
    return { ok: false, error: "Transaksi COCOK tidak dapat dikoreksi." };
  }
  if (!id_mutasi) return { ok: false, error: "ID mutasi wajib diisi." };
  const al = String(alasan ?? "").trim();
  if (al.length < 5) return { ok: false, error: "Alasan koreksi wajib diisi (min. 5 karakter)." };
  const nip = String(nip_nik ?? "").trim().toUpperCase();
  const rek = String(rekening ?? "").trim();
  if (!nip && !rek) {
    return { ok: false, error: "Isi minimal salah satu identitas: nip_nik atau rekening." };
  }
  const p = String(periode ?? "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(p)) {
    return { ok: false, error: "Periode koreksi wajib berformat YYYY-MM-01." };
  }
  const baris = { periode: p };
  if (nip) baris.nip_nik = nip;
  if (rek) baris.rekening = rek;
  return {
    ok: true,
    payload: { id_mutasi, alasan: al, rows: [baris] },
  };
}
