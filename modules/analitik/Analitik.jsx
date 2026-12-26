"use client";
import {useState,useEffect} from "react";
import {useRouter} from "next/navigation";
import {useStore} from "@/lib/store";
import {api,useBaca,simpanUnduhan} from "@/lib/api";
import {TENOR_STANDAR,DEFAULT_JASA_PERSEN,formatPersen,validasiTarif,muatAturanTarif} from "@/lib/tarif";
import {Card,Row,Muted,Tag,Btn,H,Hero,rp,Bars,Seg,Field} from "@/components/ui";
import {audit,klaster,distribusi,periodeValid,triwulan,ringkas,ekspor} from "@/lib/analitik";

export function Kas(){return <Dashboard/>}
export function Laporan(){return <Dashboard/>}
export function Npl(){return <Dashboard hanyaNpl/>}

function Dashboard({hanyaNpl=false}){
 const {s,toast}=useStore();
 const [periode,setPeriode]=useState(triwulan);
 const [filter,setFilter]=useState(periode);
 const [sibuk,setSibuk]=useState(false);
 const {data,error,ulang}=useBaca(async()=>ringkas(await api.panggil("dashboard",periode)),[periode,s.session?.user]);
 useEffect(()=>{
   window.addEventListener("focus",ulang);
   return ()=>window.removeEventListener("focus",ulang);
 },[ulang]);
 async function unduh(format){
   setSibuk(true);
   try{await ekspor(api,simpanUnduhan,periode,format)}
   catch(e){toast(e.message)}
   finally{setSibuk(false)}
 }
 return <>
 {!hanyaNpl && <Card>
 {["mulai","akhir"].map(k=><label key={k} className="block capitalize">{k}
 <input type="date" className="ml-2 p-2" value={filter[k]} onChange={e=>setFilter({...filter,[k]:e.target.value})}/></label>)}
 <Btn disabled={sibuk} onClick={()=>periodeValid(filter.mulai,filter.akhir)?setPeriode({...filter}):toast("Periksa tanggal, maksimal 366 hari")}>Terapkan periode</Btn>
 </Card>}
 {error?<Card>{error.message}<Btn onClick={ulang}>Coba lagi</Btn></Card>:!data?<Muted>Memuat laporan…</Muted>:<>
 {!hanyaNpl && <>
 <Hero small="Saldo kas" big={rp(data.saldo)} note={periode.mulai+" — "+periode.akhir}/>
 <Card><Row>Kas masuk <b>{rp(data.masuk)}</b></Row><Row>Kas keluar <b>{rp(data.keluar)}</b></Row>
 <Bars arus={data.arus}/></Card>
 <H>Simpanan</H><Card>{Object.entries(data.simpanan).map(([k,v])=><Row key={k}>{k}<b>{rp(v)}</b></Row>)}
 {!Object.keys(data.simpanan).length&&<Muted>Belum ada simpanan.</Muted>}</Card></>}
 <H>NPL · posisi saat ini</H>
 {!data.npl.length&&<Card>Tidak ada tunggakan NPL.</Card>}
 {data.npl.map(x=><Card key={x.id_pinjaman}><div className="break-all">Pinjaman {x.id_pinjaman}</div>
 <Row>{x.bulan_menunggak} bulan <b>{rp(x.sisa)}</b></Row></Card>)}
 {!hanyaNpl&&["pdf","xlsx","csv"].map(f=><Btn key={f} disabled={sibuk} onClick={()=>unduh(f)}>Ekspor {f.toUpperCase()}</Btn>)}
 </>}
 </>
}
export function Audit(){
 const {s}=useStore(),[page,setPage]=useState(0);
 const {data,error,ulang}=useBaca(()=>audit(api,s.session.role,page),[page,s.session.user]);
 return <><H>Jejak audit</H>
 {error?<Btn onClick={ulang}>Gagal memuat. Coba lagi</Btn>:!data?<Muted>Memuat audit…</Muted>:<>
 {!data.rows.length&&<Card>Belum ada aktivitas.</Card>}
 {data.rows.map(x=><Card key={x.id_log}>#{x.id_log} · {x.tabel_terdampak}
 <div><Muted>{new Date(x.waktu_kejadian).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})} WIB</Muted></div></Card>)}
 <Row><Btn disabled={!page} onClick={()=>setPage(page-1)}>Sebelumnya</Btn>
 <Btn disabled={!data.next} onClick={()=>setPage(page+1)}>Berikutnya</Btn></Row></>}
 </>
}
export function Tarif(){
 const {s,toast}=useStore();
 const role=s.session?.role;
 const bisaUbah=role==="pengurus";
 const [f,setF]=useState({nomor:"",tenor:"12",swkp:"",jasa:""});
 const [galat,setGalat]=useState("");
 const [sedang,setSedang]=useState(false);
 const {status,data,error,ulang}=useBaca(()=>muatAturanTarif(api),[]);
 const aturan=Array.isArray(data)?data:[];
 const aktif=aturan.filter(x=>x.aktif);
 const lama=aturan.filter(x=>!x.aktif);
 const set=k=>e=>setF(prev=>({...prev,[k]:e.target.value}));

 const kirim=async e=>{
  e.preventDefault();
  if(!bisaUbah)return toast("Hanya Pengurus yang boleh mengubah tarif PerSus.");
  if(sedang)return;
  setGalat("");
  const cek=validasiTarif(f);
  if(!cek.ok){setGalat(cek.error);return toast(cek.error)}
  setSedang(true);
  try{
   await api.panggil("tarif",cek.payload);
   toast("Tarif PerSus baru disimpan. Versi lama tetap tersimpan.");
   setF(prev=>({...prev,nomor:"",swkp:"",jasa:""}));
   ulang();
  }catch(err){
   const pesan=err?.message||"Gagal menyimpan tarif PerSus.";
   setGalat(pesan);
   toast(pesan);
  }finally{
   setSedang(false);
  }
 };

 return <><H>Tarif PerSus</H>
  <Card>
   <Muted>Default jasa acuan per tenor (SWKP wajib diisi Pengurus sesuai keputusan koperasi):</Muted>
   {TENOR_STANDAR.map(t=><Row key={t}><span>{t} bulan</span><Tag t="ok">Default jasa {DEFAULT_JASA_PERSEN[t]}%</Tag></Row>)}
  </Card>

  <H>Tarif aktif</H>
  {status==="memuat"&&<Card><Muted>Memuat aturan tarif...</Muted></Card>}
  {status==="gagal"&&<Card><div className="text-xs text-red-700">{error?.message||"Gagal memuat aturan tarif."}</div><Btn v="line" onClick={ulang}>Muat ulang</Btn></Card>}
  {status!=="memuat"&&status!=="gagal"&&aktif.length===0&&<Card><Muted>Belum ada tarif aktif tercatat.</Muted></Card>}
  {aktif.map(a=><Card key={a.id_aturan}>
   <Row>
    <div><b>{a.tenor_bulan} bulan</b><div><Muted>{a.nomor_persus}</Muted></div></div>
    <Tag t="ok">Aktif</Tag>
   </Row>
   <Row><Muted>Jasa</Muted><b>{formatPersen(a.persen_jasa)}</b></Row>
   <Row><Muted>SWKP</Muted><b>{formatPersen(a.persen_swkp)}</b></Row>
  </Card>)}

  {bisaUbah?<form onSubmit={kirim}>
   <H>Aturan baru</H>
   <Card>
    <Muted>Masukkan nilai persen manusia (mis. 2 untuk 2%). Aplikasi mengonversi tepat satu kali ke pecahan (0.02).</Muted>
    <div className="mt-2">
     <Field label="Nomor PerSus" placeholder="PERSUS-01/2026" value={f.nomor} onChange={set("nomor")} disabled={sedang}/>
     <Field label="Tenor (bulan)" type="number" min="1" placeholder="12" value={f.tenor} onChange={set("tenor")} disabled={sedang}/>
     <Field label="SWKP (%)" type="number" step="any" placeholder="contoh: 2" value={f.swkp} onChange={set("swkp")} disabled={sedang}/>
     <Field label="Jasa (%) — opsional bila diubah" type="number" step="any" placeholder={`default ${DEFAULT_JASA_PERSEN[Number(f.tenor)]??"—"}`} value={f.jasa} onChange={set("jasa")} disabled={sedang}/>
    </div>
    {galat&&<div className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{galat}</div>}
    <Btn type="submit" disabled={sedang}>{sedang?"Menyimpan...":"Simpan tarif baru"}</Btn>
   </Card>
  </form>:<Card><Muted>Hanya Pengurus yang dapat menerbitkan versi tarif PerSus baru.</Muted></Card>}

  {lama.length>0&&<><H>Riwayat versi lama</H>
   {lama.map(a=><Card key={a.id_aturan}>
    <Row><div><b>{a.tenor_bulan} bulan</b><div><Muted>{a.nomor_persus}</Muted></div></div><Tag t="warn">Versi lama</Tag></Row>
    <Row><Muted>Jasa {formatPersen(a.persen_jasa)}</Muted><Muted>SWKP {formatPersen(a.persen_swkp)}</Muted></Row>
   </Card>)}</>}
 </>}
export function Lainnya(){
 const {s,toast}=useStore(),[busy,setBusy]=useState(false);
 const {data,error,ulang}=useBaca(()=>distribusi(api),[s.session.user]);
 async function hitung(){
  setBusy(true);
  try{
   const n=await klaster(api,s.session.role);
   toast(n?n+" peserta dianalisis":"Peserta memenuhi syarat belum cukup");
   ulang();
  }catch(e){toast(e.message)}finally{setBusy(false)}
 }
 return <><H>Klaster anggota</H><Card>
 <Muted>Minimal tiga peserta dengan riwayat enam bulan. Label hanya informasi dan tidak menentukan keputusan kredit.</Muted>
 {error?<Btn onClick={ulang}>Coba lagi</Btn>:!data?<p>Memuat…</p>:Object.entries(data).map(([k,v])=><Row key={k}>{k}<b>{v}</b></Row>)}
 {s.session.role==="pengelola"&&<Btn disabled={busy} onClick={hitung}>Jalankan klaster</Btn>}</Card></>
}
const ROLE_LABEL={pengelola:"Pengelola",pengurus:"Pengurus",pengawas:"Pengawas"};
export function ProfilStaf(){
 const {s,logout}=useStore(),r=useRouter(),role=s.session?.role;
 const {data:saya}=useBaca(()=>api.panggil("saya"),[]);
 return <><H>Profil saya</H><Card>{[
  ["Nama",saya?.nama_lengkap||s.session?.user||"—"],
  ["NIP / NIK",saya?.nip_nik||"—"],
  ["Peran",ROLE_LABEL[role]||role||"—"],
  ["Unit kerja",saya?.unit_kerja||"—"],
  ["Status",saya?.aktif===false?"Nonaktif":"Aktif"],
 ].map(([a,b])=><Row key={a}><Muted>{a}</Muted><b>{b}</b></Row>)}</Card>
  <Audit/><Btn v="bad" onClick={()=>{logout();r.push("/staf")}}>Keluar</Btn></>}
