"use client";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {NAV} from "@/lib/nav";
import {useStore} from "@/lib/store";
export default function Shell({role,tab,children}){
 const nav=NAV[role],cur=nav.find(n=>n[0]===tab),{logout,s}=useStore(),r=useRouter(),unread=s.notif.filter(n=>n.u===s.session?.user&&!n.read).length;
 return <div className="flex h-dvh flex-col">
  <header className="flex items-center justify-between border-b-[3px] border-accent bg-brand px-4 py-3 text-white">
   <div><small className="block text-[10px] opacity-80">{role==="anggota"?"Anggota":"Staf · "+role}</small><b className="text-base">{cur?.[1]}</b></div>
   <button onClick={()=>{logout();r.push(role==="anggota"?"/":"/staf")}} className="rounded-lg border border-white/60 px-3 py-1 text-xs font-semibold">Keluar</button></header>
  <main className="flex-1 overflow-y-auto p-3.5">{children}</main>
  <nav className="flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">{nav.map(([k,l])=>
   <Link key={k} href={`/${role}/${k}`} className={`flex-1 border-t-[3px] py-2 text-center text-[10px] ${k===tab?"border-accent font-bold text-brand":"border-transparent text-slate-500"}`}>{l}{role==="anggota"&&k==="beranda"&&unread>0?` (${unread})`:""}</Link>)}</nav></div>}
