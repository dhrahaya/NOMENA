"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {useStore} from "@/lib/store";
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
export function Tarif(){const {toast}=useStore();
 return <><H>Tarif PerSus</H><Card>{[12,24,36,48].map(t=><Row key={t}><span>{t} bulan</span><Tag t="ok">Jasa flat 10%</Tag></Row>)}</Card>
  <H>Aturan baru</H><Field label="Tenor" placeholder="mis. 60 bulan"/><Field label="Jasa flat (%)" type="number" placeholder="10"/><Btn onClick={()=>toast("Tarif disimpan")}>Simpan tarif baru</Btn></>}
export function Lainnya(){
 return <><H>Klaster anggota</H><Card>{[["Rendah",71],["Sedang",39],["Tinggi",6]].map(([a,b])=><Row key={a}><span>{a}</span><b>{b}</b></Row>)}</Card></>}
const ROLE_LABEL={pengelola:"Pengelola",pengurus:"Pengurus",pengawas:"Pengawas"};
export function ProfilStaf(){const {s,logout}=useStore(),r=useRouter(),role=s.session?.role;
 return <><H>Profil saya</H><Card>{[["Username",s.session?.user],["Peran",ROLE_LABEL[role]||role],["Unit kerja","PLN Semarang"],["Status","Aktif"]].map(([a,b])=><Row key={a}><Muted>{a}</Muted><b>{b}</b></Row>)}</Card>
  <Btn v="bad" onClick={()=>{logout();r.push("/staf")}}>Keluar</Btn></>}
