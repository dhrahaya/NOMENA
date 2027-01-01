import test from "node:test";
import assert from "node:assert/strict";
import {
  KOLOM_ANGGOTA,
  labelKategori,
  validasiDaftar,
  validasiProfil,
  muatDaftarAnggota,
} from "../lib/anggota.js";

test("FE-06: validasiDaftar menjaga nol di depan rekening dan menormalisasi NIP/email", () => {
  const res = validasiDaftar({
    email: "  Calon@Example.ID ",
    nip_nik: "  ab00123 ",
    nama: "  Budi Santoso ",
    kategori: "AKTIF_PLN",
    unit: "PLN Semarang",
    rekening: "001234567890",
    bukti: "BUKTI-001",
  });
  assert.equal(res.ok, true);
  assert.equal(res.payload.email, "calon@example.id");
  assert.equal(res.payload.nip_nik, "AB00123");
  assert.equal(res.payload.rekening, "001234567890");
  assert.equal(typeof res.payload.rekening, "string");
});

test("FE-06: validasiDaftar menolak email tidak valid, bukti kosong, kategori asing, dan rekening pendek", () => {
  const base = {
    email: "user@example.id",
    nip_nik: "NIP01",
    nama: "Siti",
    kategori: "TAD",
    unit: "PLN Semarang",
    rekening: "00998877",
    bukti: "REF-1",
  };
  assert.equal(validasiDaftar({ ...base, email: "bukan-email" }).ok, false);
  assert.equal(validasiDaftar({ ...base, bukti: "   " }).ok, false);
  assert.equal(validasiDaftar({ ...base, kategori: "LAINNYA" }).ok, false);
  assert.equal(validasiDaftar({ ...base, rekening: "12345" }).ok, false);
  assert.equal(validasiDaftar({ ...base, rekening: "1234-5678" }).ok, false);
});

test("FE-06: validasiProfil hanya mengembalikan id_anggota, nama, kategori, unit", () => {
  const res = validasiProfil({
    id_anggota: "ang-1",
    nama: "Siti Aminah",
    kategori: "PENSIUNAN",
    unit: "PLN Semarang",
    rekening: "00123456",
  });
  assert.equal(res.ok, true);
  assert.deepEqual(Object.keys(res.payload).sort(), [
    "id_anggota",
    "kategori",
    "nama",
    "unit",
  ]);
});

test("FE-06: labelKategori memetakan AKTIF_PLN, PENSIUNAN, TAD", () => {
  assert.equal(labelKategori("AKTIF_PLN"), "Aktif PLN");
  assert.equal(labelKategori("PENSIUNAN"), "Pensiunan");
  assert.equal(labelKategori("TAD"), "TAD");
});

test("FE-06: muatDaftarAnggota memakai kolom eksplisit dan pagination range", async () => {
  let panggilan = null;
  const mockApi = {
    baca(tabel, kolom, opsi) {
      panggilan = { tabel, kolom, opsi };
      return Promise.resolve([]);
    },
  };
  await muatDaftarAnggota(mockApi, 1, 50);
  assert.equal(panggilan.tabel, "anggota");
  assert.deepEqual(panggilan.kolom, KOLOM_ANGGOTA);
  assert.equal(panggilan.kolom.includes("rekening"), false);
  assert.deepEqual(panggilan.opsi, {
    dari: 50,
    sampai: 99,
    urut: "id_anggota",
    naik: true,
  });
});

test("TC-06: validasiDaftar dan validasiProfil menolak unit selain PLN Semarang", () => {
  const daftar = validasiDaftar({
    email: "user@example.id", nip_nik: "AB001", nama: "Budi", kategori: "AKTIF_PLN",
    unit: "PLN Jakarta", rekening: "001234567890", bukti: "BUKTI-001",
  });
  assert.equal(daftar.ok, false);
  assert.match(daftar.error, /PLN Semarang/);
  const profil = validasiProfil({ id_anggota: "A1", nama: "Budi", kategori: "TAD", unit: "PLN Jakarta" });
  assert.equal(profil.ok, false);
  assert.match(profil.error, /PLN Semarang/);
});
