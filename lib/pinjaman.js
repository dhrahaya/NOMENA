// Helper simulasi, pengajuan KTA, dan persetujuan berjenjang (FE-09, FE-10, FE-11).

export const TENOR_SIMULASI = [12, 24, 36, 48];
export const METODE_PENCAIRAN = ["TRANSFER", "TUNAI"];
export const BATAS_PLAFON_KHUSUS = 30_000_000;

export const STATUS_PINJAMAN = [
  "DIAJUKAN",
  "ANALISIS",
  "MENUNGGU_PENGURUS",
  "MENUNGGU_PENGAWAS",
  "AKTIF",
  "MENUNGGAK",
  "LUNAS",
  "DITOLAK",
];

export const LABEL_STATUS_PINJAMAN = {
  DIAJUKAN: "Diajukan",
  ANALISIS: "Analisis Pengelola",
  MENUNGGU_PENGURUS: "Menunggu Pengurus",
  MENUNGGU_PENGAWAS: "Menunggu Pengawas",
  AKTIF: "Aktif",
  MENUNGGAK: "Menunggak",
  LUNAS: "Lunas",
  DITOLAK: "Ditolak",
};

export const KOLOM_PINJAMAN = [
 "id_pinjaman","id_anggota","plafon:plafon_disetujui","aturan_jasa_persus(tenor_bulan)",
 "id_aturan","pokok_bulanan:angsuran_pokok_bln","jasa_bulanan:angsuran_jasa_bln",
 "swkp_nominal:potongan_swkp","dana_bersih:dana_cair_bersih","metode_pencairan",
 "tujuan:tujuan_penggunaan","status_pinjaman","flag_plafon_khusus","tgl_cair","bukti_cair",
 "approval_pinjaman(keputusan,catatan)","created_at:tgl_pengajuan",
];

export function buatRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export function validasiSimulasi({ plafon, tenor } = {}) {
  const p = Number(String(plafon ?? "").replace(/[^\d]/g, ""));
  const t = Number(tenor);
  if (!Number.isFinite(p) || p <= 0) {
    return { ok: false, error: "Plafon pinjaman harus lebih dari Rp0." };
  }
  if (!Number.isInteger(t) || t <= 0) {
    return { ok: false, error: "Tenor harus bilangan bulat bulan positif." };
  }
  return { ok: true, payload: { plafon: p, tenor: t } };
}

export function validasiAjukan({
  plafon,
  tenor,
  id_aturan,
  metode,
  tujuan,
  request_id,
} = {}) {
  const sim = validasiSimulasi({ plafon, tenor });
  if (!sim.ok) return sim;
  if (!id_aturan) {
    return { ok: false, error: "Jalankan simulasi terlebih dahulu untuk memperoleh aturan tarif aktif." };
  }
  const m = String(metode || "").toUpperCase();
  if (!METODE_PENCAIRAN.includes(m)) {
    return { ok: false, error: "Metode pencairan harus TRANSFER atau TUNAI." };
  }
  const tuj = String(tujuan || "").trim();
  if (!tuj) {
    return { ok: false, error: "Tujuan pinjaman wajib diisi." };
  }
  const reqId = String(request_id || "").trim();
  if (!reqId) {
    return { ok: false, error: "request_id tidak tersedia." };
  }
  return {
    ok: true,
    payload: {
      plafon: sim.payload.plafon,
      tenor: sim.payload.tenor,
      id_aturan,
      metode: m,
      tujuan: tuj,
      request_id: reqId,
    },
  };
}

export async function muatPinjaman(klienApi, { dari = 0, sampai = 49 } = {}) {
  const rows = await klienApi.baca("pinjaman", KOLOM_PINJAMAN, {
    dari,
    sampai,
    urut: "id_pinjaman",
    naik: false,
  });
  return rows.map(row => ({
    ...row, tenor_bulan: row.aturan_jasa_persus?.tenor_bulan,
    catatan_penolakan: row.approval_pinjaman?.find(x=>x.keputusan==="DITOLAK")?.catatan
  }));
}

// Tahap keputusan yang diizinkan per peran sesuai kontrak FE-10.
export function aksiUntukPinjaman(role, pinjaman) {
  if (!pinjaman) return null;
  const st = pinjaman.status_pinjaman;
  if (role === "pengelola") {
    if (st === "DIAJUKAN") return "analisis";
    if (st === "ANALISIS") return "putus";
    if (st === "AKTIF" && !pinjaman.tgl_cair) return "cair";
  }
  if (role === "pengurus" && st === "MENUNGGU_PENGURUS") return "putus";
  if (role === "pengawas" && st === "MENUNGGU_PENGAWAS") return "putus";
  return null;
}

export function validasiPutus({ id_pinjaman, keputusan, catatan } = {}) {
  if (!id_pinjaman) return { ok: false, error: "ID pinjaman tidak valid." };
  const kep = String(keputusan || "").toUpperCase();
  if (kep !== "DISETUJUI" && kep !== "DITOLAK") {
    return { ok: false, error: "Keputusan hanya DISETUJUI atau DITOLAK." };
  }
  const cat = String(catatan || "").trim();
  if (kep === "DITOLAK" && cat.length < 5) {
    return { ok: false, error: "Alasan penolakan minimal 5 karakter." };
  }
  return {
    ok: true,
    payload: cat
      ? { id_pinjaman, keputusan: kep, catatan: cat }
      : { id_pinjaman, keputusan: kep },
  };
}

export function validasiCair({ id_pinjaman, bukti } = {}) {
  if (!id_pinjaman) return { ok: false, error: "ID pinjaman tidak valid." };
  const ref = String(bukti || "").trim();
  if (!ref) return { ok: false, error: "Nomor referensi bukti pencairan fisik wajib diisi." };
  return { ok: true, payload: { id_pinjaman, bukti: ref } };
}
