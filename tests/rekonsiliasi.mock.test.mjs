import test from "node:test";
import assert from "node:assert/strict";
import {
  validasiTagihan,
  namaBerkasTagihan,
  validasiBerkasMutasi,
  validasiKoreksiMutasi,
} from "../lib/rekonsiliasi.js";

test("FE-12: validasiTagihan menerima tanggal 10 dan 25 dengan format xlsx/csv", () => {
  const t10 = validasiTagihan({ periode: "2026-12-01", tanggal: 10, format: "csv" });
  const t25 = validasiTagihan({ periode: "2026-12-01", tanggal: 25, format: "xlsx" });
  assert.equal(t10.ok, true);
  assert.equal(t25.ok, true);
  assert.equal(namaBerkasTagihan(t10.payload), "tagihan-autodebit-2026-12-01-tgl-10.csv");
  assert.equal(namaBerkasTagihan(t25.payload), "tagihan-autodebit-2026-12-01-tgl-25.xlsx");
});

test("FE-12: validasiTagihan menolak periode salah, tanggal luar 1-28, dan format asing", () => {
  assert.equal(validasiTagihan({ periode: "2026-12-05", tanggal: 25, format: "xlsx" }).ok, false);
  assert.equal(validasiTagihan({ periode: "2026-12-01", tanggal: 29, format: "xlsx" }).ok, false);
  assert.equal(validasiTagihan({ periode: "2026-12-01", tanggal: 25, format: "pdf" }).ok, false);
});

test("FE-13: validasiBerkasMutasi menolak format asing dan ukuran > 2 MB", () => {
  assert.equal(validasiBerkasMutasi({ name: "mutasi.txt", size: 100 }).ok, false);
  assert.equal(validasiBerkasMutasi({ name: "mutasi.csv", size: 3 * 1024 * 1024 }).ok, false);
  assert.equal(validasiBerkasMutasi({ name: "mutasi.xlsx", size: 1024 }).ok, true);
});

test("FE-13: validasiKoreksiMutasi menolak status COCOK dan mewajibkan alasan serta identitas", () => {
  assert.equal(
    validasiKoreksiMutasi({
      id_mutasi: "m1",
      status: "COCOK",
      alasan: "salah pilih",
      nip_nik: "ABC123",
      periode: "2026-12-01",
    }).ok,
    false,
  );
  const ok = validasiKoreksiMutasi({
    id_mutasi: "m2",
    status: "BELUM_TERIDENTIFIKASI",
    alasan: "Identitas diperbaiki manual",
    nip_nik: "abc123",
    periode: "2026-12-01",
  });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.payload, {
    id_mutasi: "m2",
    alasan: "Identitas diperbaiki manual",
    rows: [{ periode: "2026-12-01", nip_nik: "ABC123" }],
  });
});
