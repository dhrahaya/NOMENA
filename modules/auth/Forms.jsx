"use client";
import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useStore} from "@/lib/store";
import {HOME} from "@/lib/nav";
import {Btn,Field,Hero,Card,Muted} from "@/components/ui";

export function LoginForm({staf}){
 const {login,toast}=useStore(),r=useRouter(),[u,setU]=useState(""),[p,setP]=useState("");
 const submit=e=>{e.preventDefault();const x=login(u.trim().toLowerCase(),p,staf);
  if(x.err)toast(x.err);else r.push(`/${x.role}/${HOME[x.role]}`)};
 return <form onSubmit={submit} className="p-4 pt-8">
  <Hero small="Koperasi Karyawan Luminitu" big={staf?"NOMENA Staf":"NOMENA"} note={staf?"Pengelola, Pengurus, dan Pengawas":"Simpan pinjam PLN Semarang"}/>
  <Field label="Username" value={u} onChange={e=>setU(e.target.value)} placeholder="Username" autoComplete="username"/>
  <Field label="Kata sandi" type="password" value={p} onChange={e=>setP(e.target.value)} placeholder="Kata sandi" autoComplete="current-password"/>
  <Btn type="submit">{staf?"Masuk staf":"Masuk"}</Btn>
  {staf?<><Link href="/" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">‹ Login anggota</Link><p><Muted>Akun demo: pengelola, pengurus, atau pengawas. Kata sandi: demo123</Muted></p></>
  :<><Card className="mt-4"><b>Belum menjadi anggota?</b><div><Muted>Daftar dulu. Akun aktif setelah diverifikasi Pengelola.</Muted></div><Link href="/daftar" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">Daftar anggota baru</Link></Card>
   <p><Muted>Akun demo: sari / demo123</Muted></p><Link href="/staf" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">Masuk sebagai staf</Link></>}
 </form>}

export function DaftarForm(){
 const {daftar,toast}=useStore(),r=useRouter(),[f,setF]=useState({}),set=k=>e=>setF({...f,[k]:e.target.value});
 const submit=e=>{e.preventDefault();if(f.p!==f.p2)return toast("Konfirmasi password tidak sama");
  const err=daftar((f.n||"").trim(),(f.u||"").trim().toLowerCase(),f.p||"",f.k);
  if(err)return toast(err);toast("Pendaftaran terkirim. Tunggu verifikasi Pengelola");r.push("/")};
 return <form onSubmit={submit} className="p-4">
  <h2 className="mb-3 text-base font-semibold">Anggota baru</h2>
  <Field label="Nama lengkap" placeholder="Nama sesuai identitas" onChange={set("n")}/>
  <Field label="Nomor NIK" placeholder="NIK"/>
  <label className="block text-[10px] text-slate-500">Kategori<select onChange={set("k")} className="mb-2 mt-1 w-full rounded-lg border bg-white p-2.5 text-[13px]"><option>Aktif PLN</option><option>Pensiunan</option><option>TAD</option></select></label>
  <Field label="Unit kerja" defaultValue="PLN Semarang"/>
  <Field label="Nomor rekening" placeholder="Nomor rekening bank"/>
  <Field label="Simpanan pokok" value="Rp 25.000 (terkunci)" readOnly/>
  <Field label="Foto KTP anggota" type="file"/><Field label="Bukti bayar" type="file"/>
  <Field label="Username" placeholder="Masukkan username" onChange={set("u")}/>
  <Field label="Password" type="password" placeholder="Masukkan password" onChange={set("p")}/>
  <Field label="Konfirmasi password" type="password" placeholder="Ulangi password" onChange={set("p2")}/>
  <Btn type="submit">Daftarkan anggota</Btn>
  <Link href="/" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">Kembali</Link></form>}
