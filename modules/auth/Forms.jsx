"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useStore} from "@/lib/store";
import {HOME} from "@/lib/nav";
import {Btn,Field,Hero,Card,Muted} from "@/components/ui";

// Layar perbarui sandi: tampil saat tautan pemulihan (PASSWORD_RECOVERY) aktif.
function PerbaruiSandiForm(){
 const {toast,perbaruiSandi,selesaiPemulihan}=useStore(),r=useRouter(),
  [p,setP]=useState(""),[p2,setP2]=useState(""),[busy,setBusy]=useState(false);
 const submit=async e=>{e.preventDefault();if(busy)return;
  if((p||"").length<6)return toast("Kata sandi minimal 6 karakter");
  if(p!==p2)return toast("Konfirmasi kata sandi tidak sama");
  setBusy(true);
  try{const x=await perbaruiSandi(p);
   if(x?.error){toast(x.error);return}
   toast("Kata sandi diperbarui. Silakan masuk kembali.");
   await selesaiPemulihan();
   r.replace("/");
  }finally{setBusy(false)}};
 return <form onSubmit={submit} className="p-4 pt-8">
  <Hero small="Koperasi Karyawan Luminitu" big="Perbarui kata sandi" note="Masukkan kata sandi baru untuk akun Anda"/>
  <Field label="Kata sandi baru" type="password" required minLength={6} value={p} onChange={e=>setP(e.target.value)} placeholder="Minimal 6 karakter" autoComplete="new-password"/>
  <Field label="Konfirmasi kata sandi" type="password" required value={p2} onChange={e=>setP2(e.target.value)} placeholder="Ulangi kata sandi" autoComplete="new-password"/>
  <Btn type="submit" disabled={busy}>{busy?"Menyimpan…":"Simpan kata sandi"}</Btn>
  <button type="button" onClick={selesaiPemulihan} className="mt-2 w-full rounded-lg border border-slate-200 bg-white py-2.5 text-center text-sm font-semibold text-slate-600">Batal</button>
 </form>}

// Kirim tautan pemulihan ke email sendiri. Tidak ada sandi yang diisi di sini.
function LupaSandiForm({onBatal}){
 const {toast,lupaSandi}=useStore(),[e,setE]=useState(""),[busy,setBusy]=useState(false),[kirim,setKirim]=useState(false);
 const submit=async ev=>{ev.preventDefault();if(busy)return;
  if(!e.trim())return toast("Email wajib diisi");
  setBusy(true);
  try{const x=await lupaSandi(e.trim());
   if(x?.error){toast(x.error);return}
   setKirim(true);
  }finally{setBusy(false)}};
 return <form onSubmit={submit} className="p-4 pt-8">
  <Hero small="Koperasi Karyawan Luminitu" big="Lupa kata sandi" note="Kami kirim tautan pemulihan ke email Anda"/>
  {kirim
   ?<Card><b>Tautan terkirim</b><div><Muted>Buka kotak masuk <b className="break-all">{e.trim()}</b> dan ikuti tautan untuk membuat kata sandi baru. Periksa juga folder spam.</Muted></div></Card>
   :<Field label="Email" type="email" required value={e} onChange={ev=>setE(ev.target.value)} placeholder="nama@contoh.id" autoComplete="email"/>}
  {!kirim&&<Btn type="submit" disabled={busy}>{busy?"Mengirim…":"Kirim tautan pemulihan"}</Btn>}
  <button type="button" onClick={onBatal} className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">‹ Kembali ke login</button>
 </form>}

export function LoginForm({staf}){
 const {masuk,toast,s,ready,pesan,pemulihan}=useStore(),r=useRouter(),
  [u,setU]=useState(""),[p,setP]=useState(""),[busy,setBusy]=useState(false),[lupa,setLupa]=useState(false);
 // Sudah masuk: langsung ke beranda peran, jangan tampilkan form.
 useEffect(()=>{if(ready&&s.session)r.replace(`/${s.session.role}/${HOME[s.session.role]}`)},[ready,s.session,r]);
 // Tautan pemulihan sandi: prioritaskan layar perbarui sandi.
 if(pemulihan)return <PerbaruiSandiForm/>;
 if(lupa)return <LupaSandiForm onBatal={()=>setLupa(false)}/>;
 const submit=async e=>{e.preventDefault();if(busy)return;setBusy(true);
  try{const x=await masuk(u.trim(),p,staf);
   if(x?.error){toast(x.error);return}
   r.replace(`/${x.peran}/${HOME[x.peran]}`);
  }finally{setBusy(false)}};
 return <form onSubmit={submit} className="p-4 pt-8">
  <Hero small="Koperasi Karyawan Luminitu" big={staf?"NOMENA Staf":"NOMENA"} note={staf?"Pengelola, Pengurus, dan Pengawas":"Simpan pinjam PLN Semarang"}/>
  {pesan?<p className="mb-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[12px] text-amber-800">{pesan}</p>:null}
  <Field label="Email" type="email" required value={u} onChange={e=>setU(e.target.value)} placeholder="nama@contoh.id" autoComplete="email"/>
  <Field label="Kata sandi" type="password" required value={p} onChange={e=>setP(e.target.value)} placeholder="Kata sandi" autoComplete="current-password"/>
  <Btn type="submit" disabled={busy}>{busy?"Memproses…":(staf?"Masuk staf":"Masuk")}</Btn>
  <button type="button" onClick={()=>setLupa(true)} className="mt-1 w-full py-2 text-center text-[12px] font-semibold text-brand">Lupa kata sandi?</button>
  {staf?<Link href="/" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">‹ Login anggota</Link>
  :<><Card className="mt-4"><b>Belum menjadi anggota?</b><div><Muted>Daftar dulu. Akun aktif setelah email dikonfirmasi dan diverifikasi Pengelola.</Muted></div><Link href="/daftar" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">Daftar anggota baru</Link></Card>
   <Link href="/staf" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">Masuk sebagai staf</Link></>}
 </form>}

export function DaftarForm(){
 const {authDaftar,toast}=useStore(),r=useRouter(),
  [e,setE]=useState(""),[p,setP]=useState(""),[p2,setP2]=useState(""),[busy,setBusy]=useState(false),[tahap,setTahap]=useState("form");
 const submit=async ev=>{ev.preventDefault();if(busy)return;
  if(!e.trim())return toast("Email wajib diisi");
  if((p||"").length<6)return toast("Kata sandi minimal 6 karakter");
  if(p!==p2)return toast("Konfirmasi kata sandi tidak sama");
  setBusy(true);
  try{const x=await authDaftar(e.trim(),p);
   if(x?.error){toast(x.error);return}
   if(x?.perluKonfirmasi){setTahap("konfirmasi");return}
   toast("Akun dibuat. Tunggu verifikasi Pengelola.");
   r.replace("/");
  }finally{setBusy(false)}};
 if(tahap==="konfirmasi")
  return <div className="p-4 pt-8">
   <Hero small="Koperasi Karyawan Luminitu" big="Konfirmasi email" note="Satu langkah lagi"/>
   <Card><b>Buka tautan di kotak masuk <span className="break-all">{e.trim()}</span></b>
    <div><Muted>Setelah email dikonfirmasi, masuk untuk memakai akun. Selanjutnya Pengelola memverifikasi keanggotaan sebelum layanan koperasi dapat diakses.</Muted></div></Card>
   <Link href="/" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">Masuk</Link>
  </div>;
 return <form onSubmit={submit} className="p-4 pt-8">
  <Hero small="Koperasi Karyawan Luminitu" big="Daftar anggota" note="Akun aktif setelah email dikonfirmasi dan diverifikasi Pengelola"/>
  <Field label="Email" type="email" required value={e} onChange={ev=>setE(ev.target.value)} placeholder="nama@contoh.id" autoComplete="email"/>
  <Field label="Kata sandi" type="password" required minLength={6} value={p} onChange={ev=>setP(ev.target.value)} placeholder="Minimal 6 karakter" autoComplete="new-password"/>
  <Field label="Konfirmasi kata sandi" type="password" required value={p2} onChange={ev=>setP2(ev.target.value)} placeholder="Ulangi kata sandi" autoComplete="new-password"/>
  <Card><Muted>Data keanggotaan (NIK, kategori, unit, rekening) didaftarkan Pengelola setelah email dikonfirmasi.</Muted></Card>
  <Btn type="submit" disabled={busy}>{busy?"Mendaftarkan…":"Daftar"}</Btn>
  <Link href="/" className="mt-2 block w-full rounded-lg border border-brand bg-white py-2.5 text-center text-sm font-semibold text-brand">Kembali ke login</Link>
 </form>}
