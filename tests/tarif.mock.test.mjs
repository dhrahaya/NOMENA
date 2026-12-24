import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_JASA_PERSEN,
  KOLOM_ATURAN_TARIF,
  persenKePecahan,
  formatPersen,
  validasiTarif,
  muatAturanTarif,
} from "../lib/tarif.js";

test("FE-07: input 2% menghasilkan 0.02 tepat satu kali", () => {
  assert.equal(persenKePecahan("2"), 0.02);
  assert.equal(persenKePecahan("2,5"), 0.025);
  assert.equal(formatPersen(0.02), "2%");
  assert.equal(formatPersen(0.1), "10%");
});

test("FE-07: default jasa 10/12/16/24% untuk 12/24/36/48 bulan", () => {
  assert.deepEqual(DEFAULT_JASA_PERSEN, {
    12: 10,
    24: 12,
    36: 16,
    48: 24,
  });
});

test("FE-07: validasiTarif menolak SWKP kosong, nol, negatif, atau >= 100%", () => {
  assert.equal(validasiTarif({ nomor: "P-1", tenor: "12", swkp: "" }).ok, false);
  assert.equal(validasiTarif({ nomor: "P-1", tenor: "12", swkp: "0" }).ok, false);
  assert.equal(validasiTarif({ nomor: "P-1", tenor: "12", swkp: "-1" }).ok, false);
  assert.equal(validasiTarif({ nomor: "P-1", tenor: "12", swkp: "100" }).ok, false);
  assert.equal(validasiTarif({ nomor: "P-1", tenor: "12", swkp: "120" }).ok, false);
});

test("FE-07: validasiTarif mengirim payload tanpa jasa jika jasa tidak diubah", () => {
  const res = validasiTarif({ nomor: "PERSUS-01", tenor: "24", swkp: "2", jasa: "" });
  assert.equal(res.ok, true);
  assert.deepEqual(res.payload, { nomor: "PERSUS-01", tenor: 24, swkp: 0.02 });
});

test("FE-07: validasiTarif mengonversi jasa bila diisi", () => {
  const res = validasiTarif({ nomor: "PERSUS-02", tenor: "36", swkp: "2", jasa: "16" });
  assert.equal(res.ok, true);
  assert.deepEqual(res.payload, { nomor: "PERSUS-02", tenor: 36, swkp: 0.02, jasa: 0.16 });
});

test("FE-07: muatAturanTarif membaca aturan_jasa_persus dengan kolom eksplisit", async () => {
  let panggilan = null;
  const mockApi = {
    baca(tabel, kolom, opsi) {
      panggilan = { tabel, kolom, opsi };
      return Promise.resolve([]);
    },
  };
  await muatAturanTarif(mockApi);
  assert.equal(panggilan.tabel, "aturan_jasa_persus");
  assert.deepEqual(panggilan.kolom, KOLOM_ATURAN_TARIF);
});
