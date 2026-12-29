import test from "node:test";
import assert from "node:assert/strict";
import {periodeValid,ringkas,ekspor} from "../lib/analitik.js";
test("Kas dan tanggal",()=>{
 const d=ringkas({saldo_kas:-10,arus:null});
 assert.equal(d.saldo,-10);
 assert.equal(d.masuk,0);
 assert.deepEqual(d.npl,[]);
 assert.equal(ringkas({arus:[{masuk:"5",keluar:7}]}).keluar,7);
 for(const akhir of ["2026-02-30","2025-01-01","2027-01-03",""]) assert.equal(periodeValid("2026-01-01",akhir),false);
});
test("Ekspor triwulan",async()=>{
 for(const format of ["pdf","xlsx","csv"]){
  const p={mulai:"2026-01-01",akhir:"2026-03-31"};
  let file;
  await ekspor({unduh:(a,b)=>{assert.equal(a,"dashboard");assert.deepEqual(b,{...p,format});return "mock"}},(_,nama)=>file=nama,p,format);
  assert.equal(file,"RAT-2026-01-01-2026-03-31."+format);
 }
});

import {audit,klaster,distribusi,muatDataKlaster,hitungDistribusiKlaster,filterAnggotaKlaster,hitungTrenKlaster,nadaKlaster} from "../lib/analitik.js";
test("Audit terbatas dan pagination",async()=>{
 await assert.rejects(audit({},"anggota",0),/ditolak/);
 const data=await audit({baca:(t,k,p)=>{
 assert.equal(t,"audit_log");
 assert.ok(!k.includes("detail_perubahan"));
 assert.deepEqual(p,{dari:20,sampai:40,urut:"id_log",naik:false});
 return Array(21).fill({});
 }},"pengawas",1);
 assert.equal(data.rows.length,20);
 assert.equal(data.next,true);
});
test("Klaster nol dan belum dinilai",async()=>{
 await assert.rejects(klaster({},"pengurus"),/ditolak/);
 assert.equal(await klaster({panggil:()=>0},"pengelola"),0);
 const hasil=await distribusi({baca:()=>[{aktif:true,peran_sistem:"ANGGOTA",klaster_risiko:null}]});
 assert.equal(hasil["Belum dinilai"],1);
});
test("Distribusi, filter, nada, dan tren klaster",()=>{
 const anggota=[
  {id_anggota:"A1",nama_lengkap:"Budi",nip_nik:"101",unit_kerja:"PLN",klaster_risiko:"TINGGI"},
  {id_anggota:"A2",nama_lengkap:"Ani",nip_nik:"102",unit_kerja:"PLN",klaster_risiko:"RENDAH"},
  {id_anggota:"A3",nama_lengkap:"Cici",nip_nik:"103",unit_kerja:"TAD",klaster_risiko:"RENDAH"},
  {id_anggota:"A4",nama_lengkap:"Deni",nip_nik:"104",unit_kerja:"TAD",klaster_risiko:null},
 ];
 const dist=hitungDistribusiKlaster(anggota);
 assert.deepEqual(dist.jumlah,{RENDAH:2,SEDANG:0,TINGGI:1,"Belum dinilai":1});
 assert.deepEqual(dist.persen,{RENDAH:50,SEDANG:0,TINGGI:25,"Belum dinilai":25});
 assert.equal(filterAnggotaKlaster(anggota,{label:"RENDAH"}).length,2);
 assert.equal(filterAnggotaKlaster(anggota,{label:"SEMUA",q:"102"})[0].id_anggota,"A2");
 assert.equal(filterAnggotaKlaster(anggota,{label:"Belum dinilai"})[0].id_anggota,"A4");
 assert.equal(nadaKlaster("RENDAH"),"ok");
 assert.equal(nadaKlaster("SEDANG"),"warn");
 assert.equal(nadaKlaster("TINGGI"),"bad");
 assert.equal(nadaKlaster("Belum dinilai"),"warn");
 const tren=hitungTrenKlaster([
  {periode:"2026-11-01",klaster:"RENDAH"},
  {periode:"2026-12-01",klaster:"TINGGI"},
  {periode:"2026-12-01",klaster:"RENDAH"},
 ]);
 assert.equal(tren.length,2);
 assert.equal(tren[0].periode,"2026-12-01");
 assert.equal(tren[0].TINGGI,1);
 assert.equal(tren[0].RENDAH,1);
 assert.equal(tren[0].total,2);
});
test("muatDataKlaster fallback aman saat tabel klaster v2 belum tersedia",async()=>{
 const res=await muatDataKlaster({
  async baca(tabel){
   if(tabel==="anggota") return [{id_anggota:"A1",nama_lengkap:"Budi",nip_nik:"101",unit_kerja:"PLN",kategori_anggota:"AKTIF_PLN",aktif:true,peran_sistem:"ANGGOTA",klaster_risiko:"SEDANG"}];
   throw Object.assign(new Error("relation public."+tabel+" does not exist"),{status:404});
  },
 });
 assert.equal(res.detailTersedia,false);
 assert.equal(res.total,1);
 assert.equal(res.jumlah.SEDANG,1);
 assert.deepEqual(res.tren,[]);
 assert.equal(res.anggota[0].detail,null);
});
test("muatDataKlaster menggabungkan detail fitur dan mengurutkan risiko tertinggi",async()=>{
 const res=await muatDataKlaster({
  async baca(tabel){
   if(tabel==="anggota") return [
    {id_anggota:"A1",nama_lengkap:"Ani",aktif:true,peran_sistem:"ANGGOTA",klaster_risiko:"RENDAH"},
    {id_anggota:"A2",nama_lengkap:"Budi",aktif:true,peran_sistem:"ANGGOTA",klaster_risiko:"TINGGI"},
    {id_anggota:"S1",nama_lengkap:"Staf",aktif:true,peran_sistem:"PENGELOLA",klaster_risiko:null},
   ];
   if(tabel==="klaster_hasil") return [
    {id_anggota:"A2",klaster:"TINGGI",klaster_awal:"TINGGI",rasio_telat:0.6,frekuensi_kredit:2,saldo_sukarela:100000,skor_risiko:0.8,alasan:"Telat 60%",dihitung_pada:"2026-12-29T02:00:00Z"},
   ];
   if(tabel==="klaster_riwayat") return [
    {id:1,periode:"2026-12-01",id_anggota:"A2",klaster:"TINGGI",skor_risiko:0.8},
   ];
   return [];
  },
 });
 assert.equal(res.detailTersedia,true);
 assert.equal(res.total,2);
 assert.equal(res.anggota[0].id_anggota,"A2");
 assert.equal(res.anggota[0].detail.rasio_telat,0.6);
 assert.equal(res.terakhirDihitung,"2026-12-29T02:00:00Z");
 assert.equal(res.tren.length,1);
});
