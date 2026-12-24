// Uji mock lapisan baca & pemanggilan Edge (FE-03). Tanpa jaringan / tanpa proyek nyata.
// Jalankan: node --test tests/api.mock.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { buatApi, ApiError, siapkanUnduhan } from "../lib/api.js";

const responJson = (status, body) =>
  new Response(JSON.stringify(body ?? {}), {
    status,
    headers: { "content-type": "application/json" },
  });

// Error meniru FunctionsHttpError: punya `context` berupa Response.
const errHttp = (status, body) => {
  const e = new Error("FunctionsHttpError");
  e.name = "FunctionsHttpError";
  e.context = responJson(status, body);
  return e;
};

// Error meniru FunctionsFetchError (jaringan): context bukan Response.
const errFetch = () => {
  const e = new Error("Failed to fetch");
  e.name = "FunctionsFetchError";
  e.context = e;
  return e;
};

const klienInvoke = (hasil, hitung = { n: 0 }) => ({
  functions: {
    invoke: async (nama, opts) => {
      hitung.n += 1;
      hitung.nama = nama;
      hitung.opts = opts;
      return hasil;
    },
  },
  hitung,
});

const klienBaca = ({ rows, catat }) => ({
  from: (tabel) => {
    catat.tabel = tabel;
    const chain = {
      select(kolom) {
        catat.kolom = kolom;
        return chain;
      },
      order(k, o) {
        catat.urut = k;
        catat.naik = o && o.ascending;
        return chain;
      },
      range(dari, sampai) {
        (catat.rentang ||= []).push([dari, sampai]);
        return Promise.resolve({ data: rows.slice(dari, sampai + 1), error: null });
      },
    };
    return chain;
  },
});

// --- Error HTTP tidak boleh berubah menjadi sukses ---
for (const [status, pesan] of [
  [400, "Input salah"],
  [401, "Login diperlukan"],
  [403, "Akses ditolak"],
  [409, "Referensi duplikat"],
  [503, "Layanan database gagal"],
]) {
  test(`HTTP ${status} menolak dan membawa status + pesan server`, async () => {
    const { functions } = klienInvoke({ data: null, error: errHttp(status, { error: pesan }) });
    const api = buatApi({ functions });
    await assert.rejects(
      () => api.panggil("saya"),
      (e) => {
        assert.ok(e instanceof ApiError);
        assert.equal(e.status, status);
        assert.equal(e.message, pesan);
        return true;
      },
    );
  });
}

test("offline (FunctionsFetchError) menjadi ApiError jaringan", async () => {
  const { functions } = klienInvoke({ data: null, error: errFetch() });
  const api = buatApi({ functions });
  await assert.rejects(
    () => api.panggil("saya"),
    (e) => {
      assert.equal(e.status, 0);
      assert.match(e.message, /Jaringan/);
      return true;
    },
  );
});

test("hanya field error diambil dari context (isi sensitif tidak bocor)", async () => {
  const { functions } = klienInvoke({
    data: null,
    error: errHttp(403, { error: "Akses ditolak", detail: "rekening 1234567890", token: "rahasia" }),
  });
  const api = buatApi({ functions });
  await assert.rejects(
    () => api.panggil("impor"),
    (e) => {
      assert.equal(e.message, "Akses ditolak");
      assert.ok(!/1234567890|rahasia/.test(e.message));
      return true;
    },
  );
});

test("error PostgREST tanpa context memakai message server", async () => {
  const client = {
    from: () => {
      const c = {
        select: () => c,
        order: () => c,
        range: async () => ({ data: null, error: { message: "permission denied for table anggota" } }),
      };
      return c;
    },
  };
  const api = buatApi(client);
  await assert.rejects(
    () => api.baca("anggota", ["id_anggota"]),
    (e) => {
      assert.ok(e instanceof ApiError);
      assert.match(e.message, /permission denied/);
      return true;
    },
  );
});

// --- Tidak ada retry otomatis transaksi ---
test("transaksi gagal tidak diulang otomatis", async () => {
  const k = klienInvoke({ data: null, error: errHttp(503, { error: "Layanan database gagal" }) });
  const api = buatApi({ functions: k.functions });
  await assert.rejects(() => api.panggil("setor", { nominal: 1000 }));
  assert.equal(k.hitung.n, 1);
});

// --- Jalur JSON dan FormData ---
test("jalur JSON mengirim body {aksi, ...payload}", async () => {
  const k = klienInvoke({ data: { peran_sistem: "ANGGOTA" }, error: null });
  const api = buatApi({ functions: k.functions });
  const hasil = await api.panggil("simulasi", { plafon: 12000000, tenor: 12 });
  assert.deepEqual(hasil, { peran_sistem: "ANGGOTA" });
  assert.equal(k.hitung.nama, "nomena");
  assert.deepEqual(k.hitung.opts.body, { aksi: "simulasi", plafon: 12000000, tenor: 12 });
});

test("jalur FormData mengirim objek FormData apa adanya", async () => {
  const k = klienInvoke({ data: { jumlah: 3 }, error: null });
  const form = new FormData();
  form.append("file", new Blob(["a,b\n1,2"]), "mutasi.csv");
  const api = buatApi({ functions: k.functions });
  const hasil = await api.unggah(form);
  assert.deepEqual(hasil, { jumlah: 3 });
  assert.equal(k.hitung.opts.body, form);
});

// --- Unduhan: CSV teks, XLSX/PDF Blob ---
test("CSV kembali sebagai teks", async () => {
  const api = buatApi({ functions: klienInvoke({ data: "referensi,nominal\r\nBANK-001,1300000", error: null }).functions });
  const hasil = await api.unduh("tagihan", { periode: "2026-12-01", format: "csv" });
  assert.equal(typeof hasil, "string");
});

test("XLSX/PDF kembali sebagai Blob dan diteruskan apa adanya", async () => {
  const blob = new Blob([Uint8Array.from([0x50, 0x4b, 0x03, 0x04])], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const api = buatApi({ functions: klienInvoke({ data: blob, error: null }).functions });
  const hasil = await api.unduh("dashboard", { format: "xlsx" });
  assert.ok(hasil instanceof Blob);
  assert.equal(siapkanUnduhan(hasil), hasil);
});

// --- Baca: kolom eksplisit, urutan stabil, range inklusif, tanpa duplikasi ---
test("baca memakai kolom eksplisit, urutan stabil, dan range inklusif", async () => {
  const catat = {};
  const api = buatApi(klienBaca({ rows: [{ id_anggota: "A1" }], catat }));
  await api.baca("anggota", ["id_anggota", "nama_lengkap"], {
    dari: 0,
    sampai: 49,
    urut: "id_anggota",
  });
  assert.equal(catat.tabel, "anggota");
  assert.equal(catat.kolom, "id_anggota,nama_lengkap");
  assert.equal(catat.urut, "id_anggota");
  assert.equal(catat.naik, true);
  assert.deepEqual(catat.rentang, [[0, 49]]);
});

test("dua halaman data tanpa duplikasi", async () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({ id_anggota: "A" + String(i).padStart(3, "0") }));
  const catat = {};
  const api = buatApi(klienBaca({ rows, catat }));
  const p1 = await api.baca("anggota", ["id_anggota"], { dari: 0, sampai: 49 });
  const p2 = await api.baca("anggota", ["id_anggota"], { dari: 50, sampai: 99 });
  assert.deepEqual(catat.rentang, [[0, 49], [50, 99]]);
  const gabung = [...p1, ...p2].map((r) => r.id_anggota);
  assert.equal(gabung.length, 100);
  assert.equal(new Set(gabung).size, 100);
});

test("hasil kosong mengembalikan array kosong", async () => {
  const catat = {};
  const api = buatApi(klienBaca({ rows: [], catat }));
  assert.deepEqual(await api.baca("anggota", ["id_anggota"]), []);
});

test("kolom baca wajib eksplisit", async () => {
  const api = buatApi(klienBaca({ rows: [], catat: {} }));
  await assert.rejects(
    () => api.baca("anggota", []),
    (e) => e instanceof ApiError,
  );
});
