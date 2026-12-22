"use client";
import {useState} from "react";
import {useStore,STAGES,STAGE_ROLE} from "@/lib/store";
import {Card,Row,Muted,Tag,Btn,H,rp} from "@/components/ui";
const TITLE=["Analisis kredit","Persetujuan","Validasi akhir"],LABEL=["Kirim ke Pengurus","Setujui pengajuan","Validasi & cairkan"];
function Item({a,stage,ok}){
 const {advance,tolak}=useStore(),[tg,setTg]=useState(false),[al,setAl]=useState("");
 return <Card><Row><div><b>{a.no}</b><div><Muted>{a.who} · {rp(a.amt)} · {a.tenor} bln</Muted></div></div><Tag>{STAGES[a.stage]}</Tag></Row>
  <Row><Muted>Potongan SWRP</Muted><b>Rp 240.000</b></Row><Row><Muted>Klaster risiko</Muted><Tag>Sedang</Tag></Row>
  {!tg?<><Btn disabled={!ok} onClick={()=>advance(a.no)}>{LABEL[stage]}</Btn>
   <Btn v="bad" disabled={!ok} onClick={()=>setTg(true)}>Tolak pengajuan</Btn></>
  :<><label className="mt-2 block text-[10px] text-slate-500">Alasan penolakan (wajib, terlihat oleh anggota)
    <textarea value={al} onChange={e=>setAl(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border p-2 text-[13px] text-slate-800" placeholder="Tuliskan alasan penolakan"/></label>
   <Btn v="bad" disabled={al.trim().length<5} onClick={()=>tolak(a.no,al)}>Konfirmasi tolak</Btn>
   <Btn v="line" onClick={()=>setTg(false)}>Batal</Btn></>}</Card>}
export function Approval({stage}){
 const {s}=useStore(),l=s.apps.filter(a=>a.stage===stage&&!a.rej),ok=s.session?.role===STAGE_ROLE[stage];
 return <><H>{TITLE[stage]}</H>
  {l.length===0&&<Card><Muted>Tidak ada pengajuan menunggu.</Muted></Card>}
  {l.map(a=><Item key={a.no} a={a} stage={stage} ok={ok}/>)}</>}
