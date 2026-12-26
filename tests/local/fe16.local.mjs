/** Run only on an isolated local NOMENA stack. Fixtures persist in Docker. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { buatApi } from "../../lib/api.js";
import { muatPinjaman } from "../../lib/pinjaman.js";
import { muatSemuaSimpanan } from "../../lib/simpanan.js";
import { muatAturanTarif } from "../../lib/tarif.js";
import { KOLOM_MUTASI_BANK } from "../../lib/rekonsiliasi.js";
import { audit } from "../../lib/analitik.js";

const url = "http://127.0.0.1:54321";
const { LOCAL_ANON_KEY, LOCAL_SERVICE_KEY } = process.env;
assert(LOCAL_ANON_KEY && LOCAL_SERVICE_KEY, "Use the local CLI status keys");
const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" }).trim();
assert.match(docker("context","inspect","--format","{{.Endpoints.docker.Host}}"), /^(npipe|unix):/);
assert(!process.env.DOCKER_HOST, "Unset DOCKER_HOST for local QA");
const sql = query => docker("exec","supabase_db_NOMENA","psql","-U","postgres","-d","postgres","-At","-v","ON_ERROR_STOP=1","-c",query);
const id = crypto.randomUUID().replaceAll("-","").slice(0,10).toUpperCase();
const opts = {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const client = () => createClient(url,LOCAL_ANON_KEY,opts);
const admin = createClient(url,LOCAL_SERVICE_KEY,opts);
const password = crypto.randomUUID()+"Aa1!";
const email = role => (role+id+"@example.com").toLowerCase();
const unwrap = ({data,error}) => { if(error) throw Error(error.message); return data; };
async function login(role) {
 const c=client();
 unwrap(await c.auth.signInWithPassword({email:email(role),password}));
 return {auth:c.auth,...buatApi(c)};
}
async function staff(role) {
 unwrap(await admin.auth.admin.createUser({email:email(role),password,email_confirm:true}));
 sql("select private.petugas_baru('"+email(role)+"','"+role.slice(0,7)+role.slice(-2)+id+"','QA "+role+"','"+role+"')");
 return login(role);
}
async function confirm() {
 const result=unwrap(await client().auth.signUp({email:email("member"),password}));
 assert(!result.session);
 const mail="http://127.0.0.1:54324/api/v1/";
 for(let i=0;i<30;i++){
  const list=await (await fetch(mail+"messages")).json();
  const item=list.messages.find(m=>m.To.some(t=>t.Address===email("member")));
  if(!item){await wait(500);continue}
  const msg=await (await fetch(mail+"message/"+item.ID)).json();
  const link=new URL(msg.HTML.match(/href="([^"]*\/verify\?[^"]+)"/i)[1].replaceAll("&amp;","&"));
  assert(["localhost","127.0.0.1"].includes(link.hostname));
  assert.equal(link.port,"54321");
  const res=await fetch(link,{redirect:"manual"});
  assert(res.headers.get("location")?.includes("access_token="),"Confirmation failed");
  return;
 }
 throw Error("Confirmation email missing");
}
console.log("Local QA",id);
await confirm();
const member=await login("member");
await assert.rejects(member.panggil("saya"),e=>e.status===403);
const manager=await staff("PENGELOLA"), board=await staff("PENGURUS"), supervisor=await staff("PENGAWAS");
const nip="QA"+id;
const {id_anggota}=await manager.panggil("daftar",{email:email("member"),nip_nik:nip,nama:"QA Member",kategori:"TAD",unit:"PLN Semarang",rekening:BigInt("0x"+id).toString().padStart(14,"0"),bukti:"pokok"+id});
assert.equal((await member.panggil("saya")).id_anggota,id_anggota);
await assert.rejects(member.panggil("dashboard"),e=>e.status===403);
assert.equal((await member.baca("anggota",["id_anggota"])).length,1);
console.log("Auth, Mailpit, onboarding and access OK");
const rule=await board.panggil("tarif",{nomor:id,tenor:12,swkp:0.02});
assert((await muatAturanTarif(board)).some(x=>x.id_aturan===rule.id_aturan));
const args={tenor:12,plafon:12000000};
const sim=await member.panggil("simulasi",args);
assert.equal(sim.bersih,11760000);
const {id_pinjaman}=await member.panggil("ajukan",{...args,id_aturan:sim.id_aturan,tujuan:"QA",metode:"TUNAI",request_id:crypto.randomUUID()});
const decision={id_pinjaman,keputusan:"DISETUJUI"};
await assert.rejects(supervisor.panggil("putus",decision),e=>e.status===403);
await manager.panggil("analisis",{id_pinjaman});
for(const actor of [manager,board,supervisor]) await actor.panggil("putus",decision);
await manager.panggil("cair",{id_pinjaman,bukti:"cash"+id});
assert.equal((await muatPinjaman(member))[0].tenor_bulan,12);
const schedule=await member.baca("angsuran",["id_angsuran","pokok","jasa","status_bayar"]);
assert.equal(schedule.length,12);
assert.equal(schedule[0].pokok+schedule[0].jasa,1100000);
console.log("Terms, application, three approvals and disbursement OK");
const tanggal=sql("select private.hari()");
const periode=tanggal.slice(0,8)+"01";
// Advance only this synthetic schedule by one month so the first bill is due.
assert.match(id_pinjaman,/^[a-f0-9-]{36}$/i);
sql("update public.angsuran set tgl_jatuh_tempo=tgl_jatuh_tempo-interval '1 month' where id_pinjaman='"+id_pinjaman+"'");
const csv=await manager.unduh("tagihan",{periode,format:"csv"});
assert(csv.split('\n').some(row=>row.includes(nip)&&row.includes('1300000')));
const form=new FormData();
form.append("file",new File(["referensi,tanggal,nip_nik,keterangan,nominal,periode\n"+[id,tanggal,nip,"QA",1300000,periode].join(",")],"bank.csv",{type:"text/csv"}));
assert.equal((await manager.unggah(form)).COCOK,1);
await assert.rejects(manager.unggah(form),e=>e.status===409);
assert((await manager.baca("mutasi_bank",KOLOM_MUTASI_BANK,{urut:"id_mutasi",naik:false}))[0].status==="COCOK");
assert.equal((await member.baca("angsuran",["id_angsuran","status_bayar"])).filter(x=>x.status_bayar==="LUNAS").length,1);
assert.equal((await muatSemuaSimpanan(member)).length,3);
assert((await audit(supervisor,"pengawas",0)).rows.length);
const pdf=await supervisor.unduh("dashboard",{format:"pdf"});
assert.equal(await pdf.slice(0,4).text(),"%PDF");
console.log("CSV, reconciliation, duplicate protection, savings, audit and PDF OK");
for(const actor of [member,manager,board,supervisor]) unwrap(await actor.auth.signOut());
console.log("FE-16 PASS");
