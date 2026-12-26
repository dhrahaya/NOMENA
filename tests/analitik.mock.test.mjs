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
