// Helper saldo dan transaksi simpanan (FE-08).
// Saldo per jenis dihitung dari jumlah (nominal × arah) untuk seluruh halaman.

export const JENIS_SIMPANAN = ["POKOK", "WAJIB", "SWKP", "SUKARELA", "KHUSUS"];
export const JENIS_SETOR_MANUAL = ["SUKARELA", "KHUSUS"];

export const LABEL_JENIS_SIMPANAN = {
  POKOK: "Pokok",
  WAJIB: "Wajib",
  SWKP: "SWKP",
  SUKARELA: "Sukarela",
  KHUSUS: "Khusus",
};

export const ATURAN_PELEPASAN_SIMPANAN = {
  POKOK: "Terkunci; dapat ditarik per setoran utuh setelah anggota keluar.",
  WAJIB: "Terkunci; dapat ditarik per setoran utuh setelah anggota keluar.",
  SWKP: "Terkunci selama ada kredit; dapat ditarik setelah seluruh kredit lunas.",
  SUKARELA: "Bebas disetor dan ditarik sesuai saldo tersedia.",
  KHUSUS: "Setoran manual khusus; penarikan mengikuti saldo tersedia.",
};

export const KOLOM_SIMPANAN = [
  "id_simpanan",
  "id_anggota",
  "jenis_simpanan",
  "nominal",
  "arah",
  "terkunci:is_locked",
  "bukti",
  "created_at:tgl_transaksi",
];

export const UKURAN_HALAMAN_SIMPANAN = 50;

export function hitungSaldoPerJenis(baris = []) {
  const saldo = {
    POKOK: 0,
    WAJIB: 0,
    SWKP: 0,
    SUKARELA: 0,
    KHUSUS: 0,
  };
  for (const r of baris) {
    const jenis = String(r?.jenis_simpanan || "").toUpperCase();
    const nominal = Number(r?.nominal) || 0;
    const arah = Number(r?.arah);
    if (!(jenis in saldo) || !Number.isFinite(nominal) || !Number.isFinite(arah)) {
      continue;
    }
    saldo[jenis] += nominal * arah;
  }
  return saldo;
}

export async function muatSemuaSimpanan(klienApi, ukuran = UKURAN_HALAMAN_SIMPANAN) {
  const hasil = [];
  let dari = 0;
  while (true) {
    const sampai = dari + ukuran - 1;
    const halaman = await klienApi.baca("simpanan", KOLOM_SIMPANAN, {
      dari,
      sampai,
      urut: "id_simpanan",
      naik: true,
    });
    if (!Array.isArray(halaman) || halaman.length === 0) break;
    hasil.push(...halaman);
    if (halaman.length < ukuran) break;
    dari += ukuran;
  }
  return hasil;
}

export function validasiTransaksiSimpanan({ aksi, id_anggota, jenis, nominal, bukti } = {}) {
  const operasi = String(aksi || "").toLowerCase();
  const id = String(id_anggota ?? "").trim();
  const j = String(jenis ?? "").trim().toUpperCase();
  const nom = Number(String(nominal ?? "").trim());
  const ref = String(bukti ?? "").trim();

  if (operasi !== "setor" && operasi !== "tarik") {
    return { ok: false, error: "Aksi harus setor atau tarik." };
  }
  if (!id) {
    return { ok: false, error: "ID anggota wajib diisi." };
  }
  if (!JENIS_SIMPANAN.includes(j)) {
    return { ok: false, error: "Jenis simpanan tidak dikenal." };
  }
  if (operasi === "setor" && !JENIS_SETOR_MANUAL.includes(j)) {
    return { ok: false, error: "Setoran manual hanya diizinkan untuk SUKARELA atau KHUSUS." };
  }
  if (!Number.isFinite(nom) || nom <= 0) {
    return { ok: false, error: "Nominal harus angka positif lebih dari 0." };
  }
  if (!ref) {
    return { ok: false, error: "Nomor referensi bukti transaksi wajib diisi." };
  }

  return {
    ok: true,
    aksi: operasi,
    payload: { id_anggota: id, jenis: j, nominal: nom, bukti: ref },
  };
}
