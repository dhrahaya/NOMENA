import test from "node:test";
import assert from "node:assert/strict";
import { buatApi } from "../lib/api.js";
import { buatAuth } from "../lib/auth.js";
import { validasiDaftar } from "../lib/anggota.js";
import { validasiTarif } from "../lib/tarif.js";
import { validasiSimulasi, validasiAjukan, validasiPutus, validasiCair, muatPinjaman } from "../lib/pinjaman.js";
import { validasiTagihan, validasiBerkasMutasi } from "../lib/rekonsiliasi.js";
import { ringkas } from "../lib/analitik.js";

test("FE-16: urutan payload lintas modul dengan respons Auth dan Edge sintetis", async () => {
  const email = "qa@example.invalid";
  const auth = buatAuth({ auth: { signUp: async () => ({
    data: { user: { identities: [{}] }, session: null }, error: null
  }) } });
  assert.equal((await auth.daftar(email, "test-only-16")).perluKonfirmasi, true);
  // Konfirmasi email di luar browser diasumsikan selesai pada fixture ini.
  const steps = [
    ["daftar", {id_anggota:"A"}], ["tarif", {id_aturan:1}],
    ["simulasi", {id_aturan:1}], ["ajukan", {id_pinjaman:"P"}],
    ["analisis"], ["putus"], ["putus"], ["putus"], ["cair"],
    ["tagihan","csv"], ["impor",{COCOK:1}], ["dashboard",{saldo_kas:200000}]
  ];
  const api = buatApi({functions:{invoke: async (name,{body})=>{
    assert.equal(name,"nomena");
    const [expected,data] = steps.shift();
    assert.equal(body instanceof FormData ? "impor" : body.aksi,expected);
    if(expected==="ajukan") assert.equal(body.id_aturan,1);
    if(expected==="putus") assert.equal(body.keputusan,"DISETUJUI");
    return {data,error:null};
  }}});
  const send = (action, result) => {
    assert.equal(result.ok,true,result.error);
    return api.panggil(action,result.payload);
  };
  await send("daftar",validasiDaftar({email,nip_nik:"A100",nama:"Nama Uji",kategori:"TAD",unit:"PLN Semarang",rekening:"0012345678",bukti:"UJI01"}));
  await send("tarif",validasiTarif({nomor:"UJI",tenor:12,swkp:"2"}));
  const params={plafon:12000000,tenor:12};
  const {id_aturan}=await send("simulasi",validasiSimulasi(params));
  const {id_pinjaman}=await send("ajukan",validasiAjukan({...params,id_aturan,tujuan:"Contoh",metode:"TUNAI",request_id:crypto.randomUUID()}));
  await api.panggil("analisis",{id_pinjaman});
  for(let i=0;i<3;i++) await send("putus",validasiPutus({id_pinjaman,keputusan:"DISETUJUI"}));
  await send("cair",validasiCair({id_pinjaman,bukti:"BUKTI-UJI"}));
  const tagihan=validasiTagihan({periode:"2026-12-01",format:"csv"});
  assert.equal(await api.unduh("tagihan",tagihan.payload),"csv");
  const file=new File(["referensi,tanggal,nip_nik,nominal\nR1,2026-12-25,A100,1300000"],"mutasi.csv");
  assert.equal(validasiBerkasMutasi(file).ok,true);
  const form=new FormData();
  form.append("file",file);
  assert.equal((await api.unggah(form)).COCOK,1);
  assert.equal(ringkas(await api.panggil("dashboard")).saldo,200000);
  assert.equal(steps.length,0);
});

test("FE-16: tenor dan alasan penolakan berasal dari relasi PostgREST",async()=>{
  const [p]=await muatPinjaman({baca:async(_,columns)=>{
    assert.ok(columns.includes("plafon:plafon_disetujui"));
    return [{aturan_jasa_persus:{tenor_bulan:12},approval_pinjaman:[{keputusan:"DITOLAK",catatan:"Tidak lengkap"}]}];
  }});
  assert.equal(p.tenor_bulan,12);
  assert.equal(p.catatan_penolakan,"Tidak lengkap");
});
