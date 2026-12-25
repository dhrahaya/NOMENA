import test from "node:test";
import assert from "node:assert/strict";
import {
  validasiSimulasi,
  validasiAjukan,
  buatRequestId,
  aksiUntukPinjaman,
  validasiPutus,
  validasiCair,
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
