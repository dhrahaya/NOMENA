import test from "node:test";
import assert from "node:assert/strict";
import {
  validasiSimulasi,
  validasiAjukan,
  buatRequestId,
  aksiUntukPinjaman,
  validasiPutus,
  validasiCair,
  muatSemuaAngsuran,
  hitungPengingatTenggat,
} from "../lib/pinjaman.js";

test("FE-09: validasiSimulasi memvalidasi plafon dan tenor", () => {
  const ok = validasiSimulasi({ plafon: "12000000", tenor: 12 });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.payload, { plafon: 12000000, tenor: 12 });
  assert.equal(validasiSimulasi({ plafon: 0, tenor: 12 }).ok, false);
  assert.equal(validasiSimulasi({ plafon: 12000000, tenor: 0 }).ok, false);
});

test("FE-09: validasiAjukan mewajibkan id_aturan, metode, tujuan, dan request_id", () => {
  const reqId = buatRequestId();
  const ok = validasiAjukan({
    plafon: 12000000,
    tenor: 12,
    id_aturan: "atr-1",
    metode: "TRANSFER",
    tujuan: "Renovasi rumah",
    request_id: reqId,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.payload.request_id, reqId);
  assert.equal(ok.payload.metode, "TRANSFER");
  assert.equal(
    validasiAjukan({
      plafon: 12000000,
      tenor: 12,
      id_aturan: null,
      metode: "TRANSFER",
      tujuan: "Renovasi",
      request_id: reqId,
    }).ok,
    false,
  );
  assert.equal(
    validasiAjukan({
      plafon: 12000000,
      tenor: 12,
      id_aturan: "atr-1",
      metode: "LAINNYA",
      tujuan: "Renovasi",
      request_id: reqId,
    }).ok,
    false,
  );
});

test("FE-10: aksiUntukPinjaman mematuhi urutan peran dan status", () => {
  assert.equal(aksiUntukPinjaman("pengelola", { status_pinjaman: "DIAJUKAN" }), "analisis");
  assert.equal(aksiUntukPinjaman("pengelola", { status_pinjaman: "ANALISIS" }), "putus");
  assert.equal(aksiUntukPinjaman("pengurus", { status_pinjaman: "MENUNGGU_PENGURUS" }), "putus");
  assert.equal(aksiUntukPinjaman("pengawas", { status_pinjaman: "MENUNGGU_PENGAWAS" }), "putus");
  assert.equal(aksiUntukPinjaman("pengelola", { status_pinjaman: "AKTIF", tgl_cair: null }), "cair");
  assert.equal(aksiUntukPinjaman("pengelola", { status_pinjaman: "AKTIF", tgl_cair: "2026-12-25" }), null);
  assert.equal(aksiUntukPinjaman("pengurus", { status_pinjaman: "DIAJUKAN" }), null);
});

test("FE-10: validasiPutus hanya menerima DISETUJUI atau DITOLAK tanpa REVISI", () => {
  assert.equal(validasiPutus({ id_pinjaman: "p1", keputusan: "REVISI", catatan: "perbaiki" }).ok, false);
  assert.equal(validasiPutus({ id_pinjaman: "p1", keputusan: "DITOLAK", catatan: "abc" }).ok, false);
  assert.equal(validasiPutus({ id_pinjaman: "p1", keputusan: "DISETUJUI" }).ok, true);
});

test("FE-10: validasiCair mewajibkan bukti pencairan fisik unik", () => {
  assert.equal(validasiCair({ id_pinjaman: "p1", bukti: "   " }).ok, false);
  assert.deepEqual(validasiCair({ id_pinjaman: "p1", bukti: "CAIR-001" }), {
    ok: true,
    payload: { id_pinjaman: "p1", bukti: "CAIR-001" },
  });
});

test("hitungPengingatTenggat mengelompokkan dan mengurutkan cicilan mendekati/lewat jatuh tempo", () => {
  const rows = [
    { id_angsuran: 1, id_pinjaman: "P1", cicilan_ke: 1, jatuh_tempo: "2026-12-20", pokok: 500000, jasa: 50000, status_bayar: "LUNAS" },
    { id_angsuran: 2, id_pinjaman: "P1", cicilan_ke: 2, jatuh_tempo: "2026-12-26", pokok: 500000, jasa: 50000, status_bayar: "BELUM_LUNAS" },
    { id_angsuran: 3, id_pinjaman: "P2", cicilan_ke: 1, jatuh_tempo: "2026-12-29", pokok: 400000, jasa: 40000, status_bayar: "BELUM_LUNAS" },
    { id_angsuran: 4, id_pinjaman: "P3", cicilan_ke: 1, jatuh_tempo: "2027-01-01", pokok: 300000, jasa: 30000, status_bayar: "BELUM_LUNAS" },
    { id_angsuran: 5, id_pinjaman: "P4", cicilan_ke: 1, jatuh_tempo: "2027-01-05", pokok: 200000, jasa: 20000, status_bayar: "BELUM_LUNAS" },
    { id_angsuran: 6, id_pinjaman: "P5", cicilan_ke: 1, jatuh_tempo: "2027-01-06", pokok: 200000, jasa: 20000, status_bayar: "BELUM_LUNAS" },
    { id_angsuran: 7, id_pinjaman: "P6", cicilan_ke: 1, jatuh_tempo: "tanggal-salah", pokok: 100000, jasa: 0, status_bayar: "BELUM_LUNAS" },
  ];
  const hasil = hitungPengingatTenggat(rows, { hariIni: "2026-12-29", ambangHari: 7 });
  assert.deepEqual(hasil.map((x) => x.id_angsuran), [2, 3, 4, 5]);
  assert.equal(hasil[0].tingkat, "lewat");
  assert.equal(hasil[0].nada, "bad");
  assert.equal(hasil[0].label, "Lewat 3 hari");
  assert.equal(hasil[0].total, 550000);
  assert.equal(hasil[1].tingkat, "hari_ini");
  assert.equal(hasil[1].nada, "bad");
  assert.equal(hasil[1].label, "Jatuh tempo hari ini");
  assert.equal(hasil[2].tingkat, "segera");
  assert.equal(hasil[2].nada, "bad");
  assert.equal(hasil[2].label, "3 hari lagi");
  assert.equal(hasil[3].tingkat, "segera");
  assert.equal(hasil[3].nada, "warn");
  assert.equal(hasil[3].label, "7 hari lagi");
});

test("muatSemuaAngsuran melakukan pagination sampai halaman terakhir", async () => {
  const panggilan = [];
  const mockApi = {
    async baca(tabel, kolom, opsi) {
      panggilan.push({ tabel, opsi });
      if (opsi.dari === 0) return [{ id_angsuran: 1 }, { id_angsuran: 2 }];
      return [{ id_angsuran: 3 }];
    },
  };
  const hasil = await muatSemuaAngsuran(mockApi, 2);
  assert.equal(hasil.length, 3);
  assert.equal(panggilan.length, 2);
  assert.deepEqual(panggilan[0].opsi, { dari: 0, sampai: 1, urut: "id_angsuran", naik: true });
  assert.deepEqual(panggilan[1].opsi, { dari: 2, sampai: 3, urut: "id_angsuran", naik: true });
});

test("TC-10: validasiSimulasi menolak plafon nol dan negatif, tetap menerima pemisah ribuan", () => {
  for (const v of [0, "", -1, "-1", "-5000000"]) {
    const r = validasiSimulasi({ plafon: v, tenor: 12 });
    assert.equal(r.ok, false);
    assert.match(r.error, /lebih dari Rp0/);
  }
  assert.equal(validasiSimulasi({ plafon: "12.000.000", tenor: 12 }).payload.plafon, 12000000);
});
