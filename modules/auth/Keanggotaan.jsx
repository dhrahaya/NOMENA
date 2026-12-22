"use client";
import {useState} from "react";
import {useStore} from "@/lib/store";
import {Card,Row,Muted,Tag,Btn,H,Field} from "@/components/ui";
const KAT=["Aktif PLN","Pensiunan","TAD"];
const Sel=p=><label className="block text-[10px] text-slate-500">Kategori<select {...p} className="mb-2 mt-1 w-full rounded-lg border bg-white p-2.5 text-[13px]">{KAT.map(k=><option key={k}>{k}</option>)}</select></label>;
export function Keanggotaan(){
 const {s,verif,tambah,ubah,resetPw,nonaktif,toast}=useStore(),[q,setQ]=useState(""),[open,setOpen]=useState(false),[f,setF]=useState({k:"Aktif PLN"}),set=k=>e=>setF({...f,[k]:e.target.value}),
  [sel,setSel]=useState(null),[g,setG]=useState({}),setg=k=>e=>setG({...g,[k]:e.target.value});
 const simpan=e=>{e.preventDefault();if(f.p!==f.p2)return toast("Konfirmasi password tidak sama");
  const err=tambah((f.n||"").trim(),(f.u||"").trim().toLowerCase(),f.p||"",f.k,f.unit);
  if(err)return toast(err);toast("Anggota ditambahkan");setF({k:"Aktif PLN"});setOpen(false)};
 const pilih=(u,m,x)=>{setSel({u,m});setG(m==="ubah"?{n:x.n,unit:x.unit,k:x.k}:{})};
 const kirim=e=>{e.preventDefault();const err=sel.m==="ubah"?ubah(sel.u,g.n.trim(),g.unit,g.k):resetPw(sel.u,g.p);
  if(err)return toast(err);toast(sel.m==="ubah"?"Data anggota diperbarui":"Password direset. Beritahu anggota");setSel(null)};
 const list=s.anggota.filter(x=>x.n.toLowerCase().includes(q.toLowerCase()));
 if(open)return <form onSubmit={simpan}><H>Keanggotaan</H><Card><b>Tambah anggota</b><div className="mt-2">
   <Field label="Nama lengkap" placeholder="Nama sesuai identitas" onChange={set("n")}/><Field label="Nomor NIK" placeholder="NIK"/>
   <Sel value={f.k} onChange={set("k")}/><Field label="Unit kerja" defaultValue="PLN Semarang" onChange={set("unit")}/>
   <Field label="Nomor rekening" placeholder="Nomor rekening bank"/><Field label="Username" placeholder="Username anggota" onChange={set("u")}/>
   <Field label="Password awal" type="password" placeholder="Password awal" onChange={set("p")}/><Field label="Konfirmasi password" type="password" placeholder="Ulangi password" onChange={set("p2")}/></div>
   <Btn type="submit">Simpan anggota</Btn><Btn type="button" v="line" onClick={()=>setOpen(false)}>Batal</Btn></Card></form>;
 return <><H>Keanggotaan</H><Field label="Cari" placeholder="Nama anggota" value={q} onChange={e=>setQ(e.target.value)}/>
  {list.length===0&&<Card><Muted>Tidak ada anggota yang cocok.</Muted></Card>}
  {list.map(x=><Card key={x.u}><Row><div><b>{x.n}</b><div><Muted>{x.unit} · {x.k}</Muted></div></div>
   {x.st==="Baru"?<button onClick={()=>verif(x.u)} className="rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white">Verifikasi</button>
   :<Tag t={x.st==="Aktif"?"ok":x.st==="Nonaktif"?"bad":"warn"}>{x.st}</Tag>}</Row>
   {x.st!=="Baru"&&<div className="mt-1 flex gap-1.5 text-[11px]">
    <button onClick={()=>pilih(x.u,"ubah",x)} className="flex-1 rounded-lg border border-brand py-1.5 text-brand">Ubah data</button>
    <button onClick={()=>pilih(x.u,"reset",x)} className="flex-1 rounded-lg border border-brand py-1.5 text-brand">Reset sandi</button>
    <button onClick={()=>{if(confirm((x.st==="Aktif"?"Nonaktifkan ":"Aktifkan ")+x.n+"?"))nonaktif(x.u,x.st==="Aktif")}} className="flex-1 rounded-lg border border-red-600 py-1.5 text-red-600">{x.st==="Aktif"?"Nonaktifkan":"Aktifkan"}</button></div>}
   {sel?.u===x.u&&<form onSubmit={kirim} className="mt-2 border-t pt-2">
    {sel.m==="ubah"?<><Field label="Nama lengkap" value={g.n||""} onChange={setg("n")}/><Field label="Unit kerja" value={g.unit||""} onChange={setg("unit")}/><Sel value={g.k} onChange={setg("k")}/></>
    :<Field label={"Password baru untuk "+x.u+" (min. 6 karakter)"} type="password" onChange={setg("p")}/>}
    <Btn type="submit">Simpan</Btn><Btn type="button" v="line" onClick={()=>setSel(null)}>Batal</Btn></form>}</Card>)}
  <Btn onClick={()=>setOpen(true)}>Tambah anggota</Btn></>}
