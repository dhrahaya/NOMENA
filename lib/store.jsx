"use client";
// Store sementara (localStorage). Ganti isi action dengan panggilan API Laravel + JWT.
import {createContext,useContext,useEffect,useRef,useState} from "react";
export const STAGES=["Menunggu Pengelola","Menunggu Pengurus","Menunggu Pengawas","Disetujui & cair"];
export const STAGE_ROLE=["pengelola","pengurus","pengawas"];
const NOTE=["Pengajuan dianalisis Pengelola dan diteruskan ke Pengurus","Pengajuan disetujui Pengurus, menunggu validasi Pengawas","Pengajuan divalidasi Pengawas. Dana dicairkan dan jadwal angsuran dibuat"];
const A=(u,n,k)=>({n,unit:"PLN Semarang",k,st:"Aktif",u});
const init={session:null,jt:25,loans:[],notif:[],audit:[],
 apps:[{no:"KTA-0001",u:"sari",who:"Sari W.",amt:12000000,tenor:12,stage:0}],
 anggota:[A("sari","Sari W.","Aktif PLN"),A("budi","Budi S.","Pensiunan"),A("dewi","Dewi R.","TAD")],
 acc:{sari:{p:"demo123",r:"anggota",ok:true},budi:{p:"demo123",r:"anggota",ok:true},dewi:{p:"demo123",r:"anggota",ok:true},
  pengelola:{p:"demo123",r:"pengelola"},pengurus:{p:"demo123",r:"pengurus"},pengawas:{p:"demo123",r:"pengawas"}}};
const fmt=d=>d.toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
const jadwal=(t,jt)=>{const n=new Date();return Array.from({length:t},(_,i)=>({n:i+1,due:fmt(new Date(n.getFullYear(),n.getMonth()+1+i,jt)),paid:false}))};
const note=(st,u,text)=>({...st,notif:[{id:Date.now()+Math.random(),u,text,t:new Date().toLocaleString("id-ID"),read:false},...st.notif]});
const Ctx=createContext(null);
export const useStore=()=>useContext(Ctx);
export function Providers({children}){
 const [s,setS]=useState(init),[ready,setReady]=useState(false),[msg,setMsg]=useState(""),tm=useRef(null);
 useEffect(()=>{try{const j=localStorage.getItem("nomena2");if(j)setS(JSON.parse(j))}catch{}setReady(true);
  if("serviceWorker" in navigator)navigator.serviceWorker.register("/NOMENA/sw.js").catch(()=>{});
  return ()=>clearTimeout(tm.current)},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem("nomena2",JSON.stringify(s))}catch{}},[s,ready]);
 const toast=t=>{clearTimeout(tm.current);setMsg(t);tm.current=setTimeout(()=>setMsg(""),2200)};
 const upd=(a,fn,by)=>setS(st=>{const n=fn(st);return {...n,audit:[{a,by:by||st.session?.role||"umum",t:new Date().toLocaleString("id-ID")},...n.audit]}});
 const role=s.session?.role;
 const X={
  login(u,p,staf){const a=Object.prototype.hasOwnProperty.call(s.acc,u)?s.acc[u]:null;
   if(!a||a.p!==p||staf===(a.r==="anggota"))return {err:"Username atau kata sandi salah"};
   if(a.off)return {err:"Akun dinonaktifkan. Hubungi Pengelola"};
   if(a.r==="anggota"&&!a.ok)return {err:"Akun menunggu verifikasi Pengelola"};
   upd("Login "+u,st=>({...st,session:{user:u,role:a.r}}),a.r);return {role:a.r}},
  logout(){setS(st=>({...st,session:null}))},
  daftar(n,u,p,k){if(!n||!u||!p)return "Nama, username, dan password wajib diisi";if(p.length<6)return "Password minimal 6 karakter";if(Object.prototype.hasOwnProperty.call(s.acc,u))return "Username sudah dipakai";
   upd("Anggota baru mendaftar: "+n,st=>({...st,acc:{...st.acc,[u]:{p,r:"anggota",ok:false}},anggota:[...st.anggota,{n,unit:"PLN Semarang",k:k||"Aktif PLN",st:"Baru",u}]}));return null},
  verif(u){upd("Verifikasi anggota "+u,st=>({...st,acc:{...st.acc,[u]:{...st.acc[u],ok:true}},anggota:st.anggota.map(x=>x.u===u?{...x,st:"Aktif"}:x)}))},
  tambah(n,u,p,k,unit){if(!n||!u||!p)return "Nama, username, dan password wajib diisi";if(p.length<6)return "Password minimal 6 karakter";if(Object.prototype.hasOwnProperty.call(s.acc,u))return "Username sudah dipakai";
   upd("Pengelola menambah anggota: "+n,st=>({...st,acc:{...st.acc,[u]:{p,r:"anggota",ok:true}},anggota:[...st.anggota,{n,unit:unit||"PLN Semarang",k,st:"Aktif",u}]}));return null},
  ubah(u,n,unit,k){if(!n)return "Nama wajib diisi";upd("Ubah data anggota "+u,st=>({...st,anggota:st.anggota.map(x=>x.u===u?{...x,n,unit,k}:x)}));return null},
  resetPw(u,p){if((p||"").length<6)return "Password minimal 6 karakter";upd("Reset password anggota "+u,st=>({...st,acc:{...st.acc,[u]:{...st.acc[u],p}}}));return null},
  nonaktif(u,off){upd((off?"Nonaktifkan":"Aktifkan")+" anggota "+u,st=>({...st,acc:{...st.acc,[u]:{...st.acc[u],off}},anggota:st.anggota.map(x=>x.u===u?{...x,st:off?"Nonaktif":"Aktif"}:x)}))},
  ajukan(tenor){const u=s.session.user,me=s.anggota.find(x=>x.u===u);
   upd("Pengajuan KTA baru dari "+u,st=>({...st,apps:[...st.apps,{no:"KTA-"+String(st.apps.length+1).padStart(4,"0"),u,who:me?.n||u,amt:12000000,tenor,stage:0}]}))},
  // RBAC: tahap hanya boleh diproses peran yang berwenang
  advance(no){const a=s.apps.find(x=>x.no===no);if(!a||a.rej||STAGE_ROLE[a.stage]!==role)return toast("Tidak berwenang");
   upd(no+" → "+STAGES[a.stage+1],st=>{let n={...st,apps:st.apps.map(x=>x.no===no?{...x,stage:x.stage+1}:x)};n=note(n,a.u,no+": "+NOTE[a.stage]);
    if(a.stage===2){const pk=a.amt/a.tenor,j=pk*.1;n.loans=[...n.loans,{no,u:a.u,amt:a.amt,tenor:a.tenor,pk,j,tot:pk+j,jadwal:jadwal(a.tenor,st.jt)}]}return n});toast(STAGES[a.stage+1])},
  tolak(no,alasan){const a=s.apps.find(x=>x.no===no);if(!a||a.rej||STAGE_ROLE[a.stage]!==role)return toast("Tidak berwenang");
   if((alasan||"").trim().length<5)return toast("Alasan penolakan wajib diisi (min. 5 karakter)");
   upd(no+" ditolak: "+alasan,st=>note({...st,apps:st.apps.map(x=>x.no===no?{...x,rej:{by:role,alasan:alasan.trim()}}:x)},a.u,no+" ditolak "+role+". Alasan: "+alasan.trim()));toast("Pengajuan ditolak")},
  bayar(no){upd("Angsuran dibayar "+no,st=>({...st,loans:st.loans.map(l=>{if(l.no!==no)return l;const i=l.jadwal.findIndex(j=>!j.paid);return {...l,jadwal:l.jadwal.map((j,k)=>k===i?{...j,paid:true}:j)}})}));toast("Angsuran tercatat lunas (simulasi)")},
  markRead(u){setS(st=>({...st,notif:st.notif.map(n=>n.u===u?{...n,read:true}:n)}))},
  setJt(d){upd("Ubah jatuh tempo ke "+d,st=>({...st,jt:d}))}};
 return <Ctx.Provider value={{s,ready,toast,...X}}>{children}
  {msg&&<div className="fixed bottom-20 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs text-white">{msg}</div>}</Ctx.Provider>}
