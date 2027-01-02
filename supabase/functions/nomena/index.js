import Excel from "npm:exceljs@4.4.0";
import { parse } from "npm:csv-parse@5.6.0/sync";
import { PDFDocument } from "npm:pdf-lib@1.17.1";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization,apikey,x-client-info,content-type",
  "Cache-Control": "no-store",
};
const json = (body, status = 200) => Response.json(body, { status, headers });
const bad = (msg = "Input tidak valid", status = 400) => {
  throw json({ error: msg }, status);
};
const te = new TextEncoder(), td = new TextDecoder("utf8", { fatal: true });
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const base = (v) => btoa(String.fromCharCode(...new Uint8Array(v)));
async function keys(rpc) {
  const seed = bytes(await rpc("nomena_key", {}));
  const derive = async (purpose) =>
    crypto.subtle.digest(
      "SHA-256",
      new Uint8Array([...seed, ...te.encode(purpose)]),
    );
  const aes = await crypto.subtle.importKey(
    "raw",
    await derive("rekening"),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const hmac = await crypto.subtle.importKey(
    "raw",
    await derive("index"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return {
    async tag(no) {
      if (typeof no !== "string" || !/^\d{6,30}$/.test(no)) {
        bad("Rekening wajib teks 6-30 digit");
      }
      return base(await crypto.subtle.sign("HMAC", hmac, te.encode(no)));
    },
    async encrypt(no, nip) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      return base([
        ...iv,
        ...new Uint8Array(
          await crypto.subtle.encrypt(
            { name: "AES-GCM", iv, additionalData: te.encode(nip) },
            aes,
            te.encode(no),
          ),
        ),
      ]);
    },
    async decrypt(enc, nip) {
      const data = bytes(enc);
      return td.decode(
        await crypto.subtle.decrypt(
          {
            name: "AES-GCM",
            iv: data.slice(0, 12),
            additionalData: te.encode(nip),
          },
          aes,
          data.slice(12),
        ),
      );
    },
  };
}
export async function readRows(file) {
  if (!(file instanceof File) || file.size > 2_000_000) bad();
  const buf = await file.arrayBuffer();
  let values = [];
  if (/\.csv$/i.test(file.name)) {
    values = parse(td.decode(buf), {
      bom: true,
      skip_empty_lines: true,
      max_record_size: 3000,
    });
  } else if (/\.xlsx$/i.test(file.name)) {
    const book = new Excel.Workbook();
    await book.xlsx.load(buf);
    if (book.worksheets.length !== 1) bad();
    book.worksheets[0].eachRow((row) => {
      if (row.cellCount > 7 || values.length > 1000) bad();
      values.push(Array.from(row.values.slice(1), (x) => {
        if (x instanceof Date) return x.toISOString().slice(0, 10);
        if (typeof x === "object") {
          bad("Formula atau sel kompleks tidak didukung");
        }
        return x;
      }));
    });
  } else bad();
  if (values.length < 2 || values.length > 1001) bad();
  const names = values.shift().map((x) => String(x).trim());
  if (
    new Set(names).size !== names.length || names.some((n) =>
      ![
        "referensi",
        "tanggal",
        "nip_nik",
        "rekening",
        "keterangan",
        "nominal",
        "periode",
      ].includes(n)
    )
  ) bad("Header tidak valid");
  return values.map((v) => Object.fromEntries(names.map((n, i) => [n, v[i]])));
}
export async function output(rows, format) {
  const data = rows.map((row) =>
    row.map((x) => typeof x === "string" && /^\s*[=+@-]/.test(x) ? "'" + x : x)
  );
  let body, type;
  if (format === "csv") {
    body = data.map((row) =>
      row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(",")
    ).join("\r\n");
    type = "text/csv;charset=utf-8";
  } else if (format === "xlsx") {
    const book = new Excel.Workbook();
    const sheet = book.addWorksheet("NOMENA");
    sheet.addRows(data);
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach((c) => c.width = 24);
    body = await book.xlsx.writeBuffer();
    // supabase-js hanya membaca octet-stream/pdf sebagai Blob; tipe lain dibaca teks (xlsx rusak).
    type = "application/octet-stream";
  } else if (format === "pdf") {
    const doc = await PDFDocument.create();
    let page, y = 0;
    for (const row of data) {
      if (y < 40) {
        page = doc.addPage([842, 595]);
        y = 552;
      }
      page.drawText(row.join("     "), { x: 25, y, size: 10 });
      y -= 16;
    }
    body = await doc.save();
    type = "application/pdf";
  } else bad();
  return new Response(body, {
    headers: {
      ...headers,
      "Content-Type": type,
      "Content-Disposition": 'attachment; filename="nomena.' + format + '"',
    },
  });
}
export async function handler(req) {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  try {
    const url = Deno.env.get("SUPABASE_URL"),
      secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const token = req.headers.get("authorization") || "";
    if (!/^Bearer [^ ]+$/i.test(token)) bad("Login diperlukan", 401);
    const user = await fetch(url + "/auth/v1/user", {
      headers: { apikey: secret, Authorization: token },
    });
    if (!user.ok) bad("Sesi tidak valid", 401);
    const { id: uid } = await user.json();
    if (!uid || req.method !== "POST") bad();
    const rpc = async (name, args) => {
      const res = await fetch(url + "/rest/v1/rpc/" + name, {
        method: "POST",
        headers: {
          apikey: secret,
          Authorization: "Bearer " + secret,
          "content-type": "application/json",
        },
        body: JSON.stringify(args),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "42501") bad("Akses ditolak", 403);
        if (data.code === "23505") bad("Referensi duplikat", 409);
        if (data.code === "P0001") bad(data.message);
        if (["23503", "23514"].includes(data.code) && ["daftar", "profil"].includes(args?.aksi)) {
          bad("Kategori atau unit tidak memenuhi syarat keanggotaan tertutup (AKTIF_PLN, PENSIUNAN, atau TAD di PLN Semarang)");
        }
        if (res.status >= 500) bad("Layanan database gagal", 503);
        bad("Periksa data dan status transaksi");
      }
      return data;
    };
    const run = (aksi, b = {}) => rpc("nomena_api", { uid, aksi, b });
    const me = await run("saya");
    if (Number(req.headers.get("content-length")) > 2200000) {
      bad("Berkas terlalu besar", 413);
    }
    const multipart = req.headers.get("content-type")?.startsWith(
      "multipart/form-data",
    );
    const body = multipart ? { aksi: "impor" } : await req.json();
    const { aksi, ...b } = body;
    if (aksi === "saya") return json(me);
    if (
      ["impor", "daftar", "tagihan"].includes(aksi) &&
      me.peran_sistem !== "PENGELOLA"
    ) bad("Akses ditolak", 403);
    if (aksi === "daftar") {
      const k = await keys(rpc);
      b.tag = await k.tag(b.rekening);
      b.enc = await k.encrypt(b.rekening, b.nip_nik);
      delete b.rekening;
    }
    if (aksi === "impor") {
      if (multipart) {
        b.rows = await readRows((await req.formData()).get("file"));
      }
      if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 1000) {
        bad();
      }
      const k = await keys(rpc);
      b.rows = await Promise.all(b.rows.map(async (x) => {
        const {
          nip_nik,
          rekening,
          referensi,
          tanggal,
          nominal,
          keterangan,
          periode,
        } = x;
        if (
          nip_nik &&
          (typeof nip_nik !== "string" || !/^[A-Z0-9]{1,20}$/.test(nip_nik))
        ) bad();
        if (!nip_nik && !rekening) bad();
        if (
          !b.id_mutasi &&
          (!referensi || !/^\d{4}-\d\d-\d\d$/.test(tanggal) ||
            !/^\d{1,13}(\.\d{1,2})?$/.test(nominal))
        ) bad("Format mutasi tidak valid");
        if (periode && !/^\d{4}-\d\d-01$/.test(periode)) bad();
        return {
          nip_nik: nip_nik || undefined,
          tag: rekening ? await k.tag(rekening) : undefined,
          referensi,
          tanggal,
          nominal,
          keterangan,
          periode: periode || undefined,
        };
      }));
    }
    const result = await run(aksi, b);
    if (aksi === "tagihan") {
      const k = await keys(rpc);
      const rows = [[
        "tanggal",
        "nip_nik",
        "rekening",
        "wajib",
        "angsuran",
        "total",
      ]];
      for (const x of result) {
        rows.push([
          x.tanggal,
          x.nip_nik,
          await k.decrypt(x.enc, x.nip_nik),
          x.wajib,
          x.angsuran,
          x.total,
        ]);
      }
      if (!["xlsx", "csv"].includes(b.format ?? "xlsx")) bad();
      return await output(rows, b.format ?? "xlsx");
    }
    if (aksi === "dashboard" && b.format) {
      return await output([
        ["NOMENA RAT", result.mulai, result.akhir],
        ["Saldo kas", result.saldo_kas],
        ...Object.entries(result.simpanan ?? {}),
        ["Tanggal", "Masuk", "Keluar"],
        ...(result.arus ?? []).map((x) => [x.t, x.masuk, x.keluar]),
        ["NPL saat ini", "Anggota", "Bulan", "Sisa pokok"],
        ...(result.npl_saat_ini ?? []).map(
          (x) => [x.id_pinjaman, x.id_anggota, x.bulan_menunggak, x.sisa],
        ),
      ], b.format);
    }
    return json(result);
  } catch (e) {
    return e instanceof Response
      ? e
      : json({ error: "Permintaan atau format berkas gagal diproses" }, 400);
  }
}
if (import.meta.main) Deno.serve(handler);
