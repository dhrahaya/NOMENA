import test from "node:test";
import assert from "node:assert/strict";
import {
  KOLOM_SIMPANAN,
  hitungSaldoPerJenis,
  muatSemuaSimpanan,
  validasiTransaksiSimpanan,
} from "../lib/simpanan.js";

test("FE-08: hitungSaldoPerJenis menghitung nominal × arah terpisah per jenis", () => {
  const saldo = hitungSaldoPerJenis([
    { jenis_simpanan: "POKOK", nominal: 25000, arah: 1 },
    { jenis_simpanan: "WAJIB", nominal: 200000, arah: 1 },
    { jenis_simpanan: "WAJIB", nominal: 200000, arah: 1 },
    { jenis_simpanan: "SUKARELA", nominal: 500000, arah: 1 },
    { jenis_simpanan: "SUKARELA", nominal: 150000, arah: -1 },
    { jenis_simpanan: "SWKP", nominal: 240000, arah: 1 },
  ]);
  assert.deepEqual(saldo, {
    POKOK: 25000,
    WAJIB: 400000,
    SWKP: 240000,
    SUKARELA: 350000,
    KHUSUS: 0,
  });
});

test("FE-08: muatSemuaSimpanan memuat dua halaman transaksi sampai habis", async () => {
  const panggilan = [];
  const mockApi = {
    baca(tabel, kolom, opsi) {
      panggilan.push({ tabel, kolom, opsi });
      if (opsi.dari === 0) {
        return Promise.resolve([
          { id_simpanan: 1, jenis_simpanan: "WAJIB", nominal: 200000, arah: 1 },
          { id_simpanan: 2, jenis_simpanan: "SUKARELA", nominal: 100000, arah: 1 },
        ]);
      }
      return Promise.resolve([
        { id_simpanan: 3, jenis_simpanan: "SUKARELA", nominal: 50000, arah: -1 },
      ]);
    },
  };
  const hasil = await muatSemuaSimpanan(mockApi, 2);
  assert.equal(hasil.length, 3);
  assert.equal(panggilan.length, 2);
  assert.equal(panggilan[0].tabel, "simpanan");
  assert.deepEqual(panggilan[0].kolom, KOLOM_SIMPANAN);
  assert.equal(panggilan[1].opsi.dari, 2);
});

test("FE-08: validasiTransaksiSimpanan hanya mengizinkan setor manual SUKARELA/KHUSUS", () => {
  assert.equal(
    validasiTransaksiSimpanan({
      aksi: "setor",
      id_anggota: "ang-1",
      jenis: "POKOK",
      nominal: 25000,
      bukti: "B-1",
    }).ok,
    false,
  );
  assert.equal(
    validasiTransaksiSimpanan({
      aksi: "setor",
      id_anggota: "ang-1",
      jenis: "WAJIB",
      nominal: 200000,
      bukti: "B-2",
    }).ok,
    false,
  );
  const okSetor = validasiTransaksiSimpanan({
    aksi: "setor",
    id_anggota: "ang-1",
    jenis: "SUKARELA",
    nominal: "100000",
    bukti: "B-3",
  });
  assert.equal(okSetor.ok, true);
  assert.deepEqual(okSetor.payload, {
    id_anggota: "ang-1",
    jenis: "SUKARELA",
    nominal: 100000,
    bukti: "B-3",
  });
});

test("FE-08: validasiTransaksiSimpanan menolak nominal <= 0 atau bukti kosong", () => {
  assert.equal(
    validasiTransaksiSimpanan({
      aksi: "tarik",
      id_anggota: "ang-1",
      jenis: "SUKARELA",
      nominal: 0,
      bukti: "B-4",
    }).ok,
    false,
  );
  assert.equal(
    validasiTransaksiSimpanan({
      aksi: "tarik",
      id_anggota: "ang-1",
      jenis: "SUKARELA",
      nominal: 50000,
      bukti: "   ",
    }).ok,
    false,
  );
});
