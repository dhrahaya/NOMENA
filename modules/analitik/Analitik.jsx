"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {useStore} from "@/lib/store";
import {api,useBaca} from "@/lib/api";
import {TENOR_STANDAR,DEFAULT_JASA_PERSEN,formatPersen,validasiTarif,muatAturanTarif} from "@/lib/tarif";
import {Card,Row,Muted,Tag,Btn,H,Hero,Bars,Seg,Field} from "@/components/ui";
export function Kas(){return <><Hero small="Saldo kas tersedia" big="Rp 248.500.000" note="Kas harian"/>
 <div className="grid grid-cols-2 gap-2">{[["Kas masuk","Rp 91,2 jt"],["Kas keluar","Rp 24,0 jt"],["DAWP terlambat","Rp 10,4 jt"],["Menunggak","3 anggota"]].map(([a,b])=><Card key={a}><Muted>{a}</Muted><div><b>{b}</b></div></Card>)}</div>
 <Card><Muted>Arus kas 6 bulan</Muted><Bars/></Card></>}
export function Laporan(){const {toast}=useStore(),[t,setT]=useState(0);
 return <><H>Laporan</H><Seg items={["Tw 1","Tw 2","Tw 3","Tw 4"]} value={t} onChange={setT}/>
  <Card><Row><span>Pendapatan jasa</span><b>Rp 452 jt</b></Row><Row><span>Total simpanan</span><b>Rp 750 jt</b></Row><Row><span>NPL</span><b>2,3%</b></Row><Bars/></Card>
  <Btn onClick={()=>toast("PDF dibuat")}>Ekspor PDF</Btn><Btn v="line" onClick={()=>toast("Excel dibuat")}>Ekspor Excel</Btn></>}
export function Npl(){const {toast}=useStore();
 return <><H>Tunggakan NPL</H><div className="grid grid-cols-2 gap-2"><Card><Muted>Lancar</Muted><div><b>108</b></div></Card><Card><Muted>Perhatian</Muted><div><b>4</b></div></Card></div>
  {[["KTA-0007","Menunggak","bad"],["KTA-0010","Perhatian","warn"],["KTA-0021","Perhatian","warn"]].map(([a,b,t])=><Card key={a}><Row><span>{a}</span><Tag t={t}>{b}</Tag></Row></Card>)}
  <Btn v="line" onClick={()=>toast("Daftar diunduh")}>Unduh daftar</Btn></>}
export function Audit(){const {s}=useStore();
 return <><H>Jejak audit</H>{s.audit.length===0&&<Card><Muted>Belum ada aktivitas.</Muted></Card>}
  {s.audit.map((x,i)=><Card key={`${s.audit.length-i}-${x.a}`}><Row><div>{x.a}<div><Muted>{x.by} · {x.t}</Muted></div></div><Tag t="ok">Valid</Tag></Row></Card>)}</>}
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
 return <><H>Klaster anggota</H><Card>{[["Rendah",71],["Sedang",39],["Tinggi",6]].map(([a,b])=><Row key={a}><span>{a}</span><b>{b}</b></Row>)}</Card></>}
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
  <Btn v="bad" onClick={()=>{logout();r.push("/staf")}}>Keluar</Btn></>}
