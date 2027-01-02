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
 "approval_pinjaman(keputusan,catatan)","anggota(nama_lengkap,klaster_risiko)","created_at:tgl_pengajuan",
];

export function buatRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export function validasiSimulasi({ plafon, tenor } = {}) {
  const raw = String(plafon ?? "").trim();
  // Tanda minus tidak boleh dibuang diam-diam (−1 bukan Rp1).
  // Hanya angka bulat (boleh berpemisah ribuan). "1e7" atau "1000000.5" tidak boleh diubah diam-diam.
  if (raw && !raw.startsWith("-") && !/^(\d+|\d{1,3}(\.\d{3})+)$/.test(raw)) {
    return { ok: false, error: "Plafon pinjaman harus berupa angka bulat rupiah." };
  }
  const p = raw.startsWith("-") ? -1 : Number(raw.replaceAll(".", ""));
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
    ...row,
    tenor_bulan: row.aturan_jasa_persus?.tenor_bulan,
    catatan_penolakan: row.approval_pinjaman?.find(x=>x.keputusan==="DITOLAK")?.catatan,
    nama_peminjam: row.anggota?.nama_lengkap ?? null,
    klaster_risiko: row.anggota?.klaster_risiko ?? null,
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

export const KOLOM_ANGSURAN = [
  "id_angsuran",
  "id_pinjaman",
  "cicilan_ke:angsuran_ke",
  "jatuh_tempo:tgl_jatuh_tempo",
  "pokok",
  "jasa",
  "status_bayar",
  "tgl_bayar",
];

export const AMBANG_PENGINGAT_HARI = 7;
export const UKURAN_HALAMAN_ANGSURAN = 100;

export async function muatSemuaAngsuran(klienApi, ukuran = UKURAN_HALAMAN_ANGSURAN) {
  const hasil = [];
  let dari = 0;
  while (true) {
    const sampai = dari + ukuran - 1;
    const halaman = await klienApi.baca("angsuran", KOLOM_ANGSURAN, {
      dari,
      sampai,
      urut: "id_angsuran",
      naik: true,
    });
    if (!Array.isArray(halaman) || halaman.length === 0) break;
    hasil.push(...halaman);
    if (halaman.length < ukuran) break;
    dari += ukuran;
  }
  return hasil;
}

function parseTanggalIsoUtc(nilai) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(nilai || "").trim());
  if (!m) return null;
  const tahun = Number(m[1]);
  const bulan = Number(m[2]);
  const hari = Number(m[3]);
  const ms = Date.UTC(tahun, bulan - 1, hari);
  const dt = new Date(ms);
  if (
    dt.getUTCFullYear() !== tahun ||
    dt.getUTCMonth() !== bulan - 1 ||
    dt.getUTCDate() !== hari
  ) {
    return null;
  }
  return ms;
}

export function hariIniWib(sekarang = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(sekarang);
}

// Hitung pengingat tenggat pembayaran dari daftar angsuran belum lunas.
// Mengembalikan cicilan yang sudah lewat jatuh tempo, jatuh tempo hari ini,
// atau akan jatuh tempo dalam `ambangHari` hari ke depan (urut paling mendesak).
export function hitungPengingatTenggat(
  angsuran = [],
  { hariIni = hariIniWib(), ambangHari = AMBANG_PENGINGAT_HARI } = {},
) {
  const hariIniMs = parseTanggalIsoUtc(hariIni);
  if (hariIniMs === null || !Array.isArray(angsuran)) return [];
  const hasil = [];
  for (const r of angsuran) {
    if (String(r?.status_bayar || "").toUpperCase() === "LUNAS") continue;
    const jatuhTempo = r?.jatuh_tempo ?? r?.tgl_jatuh_tempo;
    const jtMs = parseTanggalIsoUtc(jatuhTempo);
    if (jtMs === null) continue;
    const sisaHari = Math.round((jtMs - hariIniMs) / 86_400_000);
    if (sisaHari > ambangHari) continue;
    const total = (Number(r?.pokok) || 0) + (Number(r?.jasa) || 0);
    let tingkat;
    let label;
    let nada;
    if (sisaHari < 0) {
      tingkat = "lewat";
      label = `Lewat ${Math.abs(sisaHari)} hari`;
      nada = "bad";
    } else if (sisaHari === 0) {
      tingkat = "hari_ini";
      label = "Jatuh tempo hari ini";
      nada = "bad";
    } else {
      tingkat = "segera";
      label = `${sisaHari} hari lagi`;
      nada = sisaHari <= 3 ? "bad" : "warn";
    }
    hasil.push({
      id_angsuran: r?.id_angsuran,
      id_pinjaman: r?.id_pinjaman,
      cicilan_ke: r?.cicilan_ke ?? r?.angsuran_ke,
      jatuh_tempo: jatuhTempo,
      total,
      sisa_hari: sisaHari,
      tingkat,
      label,
      nada,
    });
  }
  hasil.sort(
    (a, b) =>
      a.sisa_hari - b.sisa_hari ||
      String(a.id_pinjaman || "").localeCompare(String(b.id_pinjaman || "")) ||
      (Number(a.cicilan_ke) || 0) - (Number(b.cicilan_ke) || 0),
  );
  return hasil;
}

export function validasiCair({ id_pinjaman, bukti } = {}) {
  if (!id_pinjaman) return { ok: false, error: "ID pinjaman tidak valid." };
  const ref = String(bukti || "").trim();
  if (!ref) return { ok: false, error: "Nomor referensi bukti pencairan fisik wajib diisi." };
  return { ok: true, payload: { id_pinjaman, bukti: ref } };
}
