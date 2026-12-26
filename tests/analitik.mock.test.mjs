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

import {audit,klaster,distribusi} from "../lib/analitik.js";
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
