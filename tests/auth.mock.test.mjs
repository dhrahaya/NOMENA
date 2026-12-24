// Uji mock alur Auth (FE-05) memakai node:test, tanpa jaringan / proyek nyata.
// Cakupan: email belum terkonfirmasi, email sudah terdaftar, tautan pemulihan
// kedaluwarsa, dan klasifikasi "akun belum ditautkan" (403 dari aksi `saya`).
import { test } from "node:test";
import assert from "node:assert/strict";
import { buatAuth, urlKembaliAuth, alasanSesi } from "../lib/auth.js";

const klien = (auth) => ({ auth });
const LOKASI = { origin: "https://contoh.github.io" };

test("urlKembaliAuth memakai origin + /NOMENA/ dan fallback saat tanpa window", () => {
  assert.equal(urlKembaliAuth(LOKASI), "https://contoh.github.io/NOMENA/");
  assert.equal(urlKembaliAuth(null), "/NOMENA/");
});

test("daftar menolak email atau sandi kosong", async () => {
  const auth = buatAuth(klien({ signUp: async () => assert.fail("tidak boleh dipanggil") }));
  assert.match((await auth.daftar("", "rahasia")).error, /wajib diisi/i);
  assert.match((await auth.daftar("a@b.c", "")).error, /wajib diisi/i);
});

test("daftar menolak sandi kurang dari 6 karakter", async () => {
  const auth = buatAuth(klien({ signUp: async () => assert.fail("tidak boleh dipanggil") }));
  assert.match((await auth.daftar("a@b.c", "123")).error, /minimal 6/i);
});

test("daftar sukses tanpa sesi → perlu konfirmasi email", async () => {
  const auth = buatAuth(
    klien({ signUp: async () => ({ data: { user: { identities: [{}] }, session: null }, error: null }) }),
  );
  assert.deepEqual(await auth.daftar("A@B.co", "rahasia123", LOKASI), { perluKonfirmasi: true });
});

test("daftar mengirim emailRedirectTo /NOMENA/", async () => {
  let dilihat;
  const auth = buatAuth(
    klien({
      signUp: async (args) => {
        dilihat = args;
        return { data: { user: { identities: [{}] }, session: null }, error: null };
      },
    }),
  );
  await auth.daftar("a@b.co", "rahasia123", LOKASI);
  assert.equal(dilihat.email, "a@b.co");
  assert.equal(dilihat.options.emailRedirectTo, "https://contoh.github.io/NOMENA/");
});

test("daftar dengan sesi (konfirmasi nonaktif) → tidak perlu konfirmasi", async () => {
  const auth = buatAuth(
    klien({ signUp: async () => ({ data: { user: { identities: [{}] }, session: { access_token: "x" } }, error: null }) }),
  );
  assert.deepEqual(await auth.daftar("a@b.co", "rahasia123", LOKASI), { perluKonfirmasi: false });
});

test("daftar mendeteksi email sudah terdaftar lewat pesan error", async () => {
  const auth = buatAuth(
    klien({ signUp: async () => ({ data: null, error: { message: "User already registered", status: 400 } }) }),
  );
  assert.match((await auth.daftar("a@b.co", "rahasia123")).error, /sudah terdaftar/i);
});

test("daftar mendeteksi email sudah terdaftar lewat identities kosong", async () => {
  const auth = buatAuth(
    klien({ signUp: async () => ({ data: { user: { identities: [] }, session: null }, error: null }) }),
  );
  assert.match((await auth.daftar("a@b.co", "rahasia123")).error, /sudah terdaftar/i);
});

test("daftar memetakan kegagalan jaringan", async () => {
  const auth = buatAuth(
    klien({ signUp: async () => ({ data: null, error: { message: "Failed to fetch", status: 0 } }) }),
  );
  assert.match((await auth.daftar("a@b.co", "rahasia123")).error, /jaringan/i);
});

test("lupa menolak email kosong dan sukses mengirim tautan", async () => {
  const kosong = buatAuth(klien({ resetPasswordForEmail: async () => assert.fail("tidak dipanggil") }));
  assert.match((await kosong.lupa("")).error, /wajib diisi/i);
  let diterima;
  const auth = buatAuth(
    klien({
      resetPasswordForEmail: async (email, opts) => {
        diterima = { email, opts };
        return { error: null };
      },
    }),
  );
  assert.deepEqual(await auth.lupa("A@B.co", LOKASI), { terkirim: true });
  assert.equal(diterima.email, "a@b.co");
  assert.equal(diterima.opts.redirectTo, "https://contoh.github.io/NOMENA/");
});

test("perbarui menolak sandi pendek", async () => {
  const auth = buatAuth(klien({ updateUser: async () => assert.fail("tidak dipanggil") }));
  assert.match((await auth.perbarui("123")).error, /minimal 6/i);
});

test("perbarui menandai tautan pemulihan kedaluwarsa", async () => {
  const auth = buatAuth(
    klien({ updateUser: async () => ({ error: { message: "Token has expired or is invalid", status: 401 } }) }),
  );
  assert.match((await auth.perbarui("rahasia123")).error, /kedaluwarsa/i);
});

test("perbarui sukses hanya untuk akun sendiri", async () => {
  const auth = buatAuth(klien({ updateUser: async (args) => ({ data: { user: { id: "u1", ...args } }, error: null }) }));
  assert.deepEqual(await auth.perbarui("rahasia123"), { ok: true });
});

test("alasanSesi memisahkan belum ditautkan (403), kedaluwarsa (401) dan gagal", () => {
  assert.equal(alasanSesi({ status: 403 }).alasan, "belum_taut");
  assert.equal(alasanSesi({ status: 401 }).alasan, "kedaluwarsa");
  assert.equal(alasanSesi({ status: 500, message: "boom" }).alasan, "gagal");
});
