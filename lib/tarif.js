// Helper aturan tarif PerSus (FE-07).
// Input persen manusia (mis. "2" untuk 2%) dikonversi tepat satu kali ke pecahan (0.02).

export const DEFAULT_JASA_PERSEN = {
  12: 10,
  24: 12,
  36: 16,
  48: 24,
};

export const TENOR_STANDAR = [12, 24, 36, 48];

export const KOLOM_ATURAN_TARIF = [
  "id_aturan",
  "nomor_persus",
  "tenor_bulan",
  "persen_jasa:persen_jasa_flat",
  "persen_swkp",
  "aktif:is_active",
];

export function persenKePecahan(nilai) {
  const teks = String(nilai ?? "").trim().replace(",", ".");
  if (!teks) return NaN;
  const angka = Number(teks);
  if (!Number.isFinite(angka)) return NaN;
  return Number((angka / 100).toFixed(8));
}

export function formatPersen(pecahan) {
  const angka = Number(pecahan);
  if (!Number.isFinite(angka)) return "—";
  const persen = angka * 100;
  return `${Number.isInteger(persen) ? persen : Number(persen.toFixed(4))}%`;
}

export function validasiTarif(form = {}) {
  const nomor = String(form.nomor ?? "").trim();
  const tenor = Number(String(form.tenor ?? "").trim());
  const swkp = persenKePecahan(form.swkp);
  const jasaRaw = String(form.jasa ?? "").trim();

  if (!nomor) {
    return { ok: false, error: "Nomor PerSus wajib diisi." };
  }
  if (!Number.isInteger(tenor) || tenor <= 0) {
    return { ok: false, error: "Tenor harus bilangan bulat bulan positif (mis. 12, 24, 36, 48)." };
  }
  if (!Number.isFinite(swkp) || swkp <= 0 || swkp >= 1) {
    return { ok: false, error: "SWKP wajib diisi dalam rentang lebih dari 0% dan kurang dari 100%." };
  }

  const payload = { nomor, tenor, swkp };
  if (jasaRaw !== "") {
    const jasa = persenKePecahan(jasaRaw);
    if (!Number.isFinite(jasa) || jasa < 0 || jasa >= 1) {
      return { ok: false, error: "Jasa harus berupa persentase valid antara 0% dan kurang dari 100%." };
    }
    payload.jasa = jasa;
  }

  return { ok: true, payload };
}

export function muatAturanTarif(klienApi, { dari = 0, sampai = 99 } = {}) {
  return klienApi.baca("aturan_jasa_persus", KOLOM_ATURAN_TARIF, {
    dari,
    sampai,
    urut: "id_aturan",
    naik: false,
  });
}
