import { output, readRows } from "../functions/nomena/index.js";
for (const format of ["xlsx", "csv", "pdf"]) {
  Deno.test(format, async () => {
    const response = await output([["nip_nik", "rekening", "nominal"], [
      "000123",
      "00001234",
      200000,
    ]], format);
    const file = new File([await response.arrayBuffer()], "test." + format);
    if (!file.size) throw Error("file");
    if (format !== "pdf") {
      const [row] = await readRows(file);
      if (row.rekening !== "00001234" || row.nip_nik !== "000123") {
        throw Error("leading zero");
      }
    }
  });
}
import { handler } from "../functions/nomena/index.js";
Deno.test("Auth, AES-GCM, tag dan ekspor", async () => {
  const original = globalThis.fetch;
  let stored;
  try {
    globalThis.fetch = (url, init) => {
      if (url.endsWith("/user")) return Response.json({ id: "petugas" });
      if (url.endsWith("nomena_key")) {
        return Response.json(btoa("a".repeat(32)));
      }
      const { uid, aksi, b } = JSON.parse(init.body);
      if (uid !== "petugas") throw Error("spoof");
      if (aksi === "saya") return Response.json({ peran_sistem: "PENGELOLA" });
      if (aksi === "daftar") {
        stored = b;
        return Response.json({ ok: true });
      }
      if (aksi === "tagihan") return Response.json([stored]);
      throw Error("aksi");
    };
    const request = (body) =>
      handler(
        new Request("https://example.invalid", {
          method: "POST",
          headers: { authorization: "Bearer dummy" },
          body: JSON.stringify(body),
        }),
      );
    const res = await request({
      aksi: "daftar",
      uid: "spoof",
      nip_nik: "TEST",
      rekening: "0012345678",
    });
    if (
      !res.ok || !stored.tag || !stored.enc ||
      JSON.stringify(stored).includes("0012345678")
    ) throw Error("plaintext");
    const csv = await request({ aksi: "tagihan", format: "csv" });
    if (!(await csv.text()).includes("0012345678")) throw Error("round-trip");
    stored.nip_nik = "OTHER";
    if ((await request({ aksi: "tagihan" })).ok) throw Error("AAD");
  } finally {
    globalThis.fetch = original;
  }
});
