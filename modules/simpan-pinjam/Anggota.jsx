"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useStore,STAGES} from "@/lib/store";
import {api,useBaca} from "@/lib/api";
import {TENOR_SIMULASI,METODE_PENCAIRAN,LABEL_STATUS_PINJAMAN,buatRequestId,validasiSimulasi,validasiAjukan,muatPinjaman} from "@/lib/pinjaman";
import {JENIS_SIMPANAN,LABEL_JENIS_SIMPANAN,ATURAN_PELEPASAN_SIMPANAN,hitungSaldoPerJenis,muatSemuaSimpanan} from "@/lib/simpanan";
import {Card,Row,Muted,Tag,Btn,H,Hero,Seg,Field,rp} from "@/components/ui";
const useMe=()=>{const st=useStore();const u=st.s.session?.user;return {...st,u,me:st.s.anggota.find(x=>x.u===u)||{}}};

export function Beranda(){const {s,u,me,markRead}=useMe(),ls=s.loans.filter(l=>l.u===u),ns=s.notif.filter(n=>n.u===u),unread=ns.filter(n=>!n.read).length;
 return <><Hero small="Total simpanan" big="Rp 6.425.000" note={"Anggota "+(me.st||"")+" · "+me.n}/>
  {ls.length===0&&<Card><Muted>Belum ada pinjaman aktif.</Muted></Card>}
  {ls.map(l=>{const sisa=l.jadwal.filter(j=>!j.paid),nx=sisa[0];
   return <Card key={l.no}><Row><b>Pinjaman {l.no}</b><Tag t={nx?"ok":"warn"}>{nx?"Aktif":"Lunas"}</Tag></Row>
    <Row><Muted>Sisa pokok</Muted><b>{rp(l.pk*sisa.length)}</b></Row>
    {nx&&<Row><Muted>Angsuran berikutnya ({nx.due})</Muted><b>{rp(l.tot)}</b></Row>}</Card>})}
  <Link href="/anggota/ajukan" className="mt-2 block w-full rounded-lg border border-brand bg-brand py-2.5 text-center text-sm font-semibold text-white">Ajukan pinjaman</Link>
  <H>Pemberitahuan {unread>0&&<Tag t="bad">{unread} baru</Tag>}</H>
  {ns.length===0&&<Card><Muted>Belum ada pemberitahuan.</Muted></Card>}
  {ns.slice(0,8).map(n=><Card key={n.id} className={n.read?"":"border-brand"}><div className={n.read?"":"font-semibold"}>{n.text}</div><Muted>{n.t}</Muted></Card>)}
  {unread>0&&<Btn v="line" onClick={()=>markRead(u)}>Tandai semua dibaca</Btn>}</>}

export function Ajukan(){
 const {toast}=useStore();
 const [plafon,setPlafon]=useState("12000000");
 const [tenor,setTenor]=useState(12);
 const [metode,setMetode]=useState("TRANSFER");
 const [tujuan,setTujuan]=useState("");
 const [sim,setSim]=useState({status:"idle",data:null,error:null});
 const [reqId,setReqId]=useState(()=>buatRequestId());
 const [sedang,setSedang]=useState(false);
 const [galat,setGalat]=useState("");
 const seqRef=useRef(0);
 const {status:stList,data:listData,ulang:ulangList}=useBaca(()=>muatPinjaman(api),[]);
 const mine=Array.isArray(listData)?listData:[];

 useEffect(()=>{
  const cek=validasiSimulasi({plafon,tenor});
  if(!cek.ok){setSim({status:"gagal",data:null,error:cek.error});return}
  const seq=++seqRef.current;
  setSim({status:"memuat",data:null,error:null});
  api.panggil("simulasi",cek.payload).then(
   data=>{if(seq===seqRef.current)setSim({status:"sukses",data,error:null})},
   err=>{if(seq===seqRef.current)setSim({status:"gagal",data:null,error:err?.message||"Simulasi gagal."})}
  );
 },[plafon,tenor]);

 const kirim=async e=>{
  e.preventDefault();
  if(sedang)return;
  setGalat("");
  const d=sim.data;
  const cek=validasiAjukan({plafon,tenor,id_aturan:d?.id_aturan,metode,tujuan,request_id:reqId});
  if(!cek.ok){setGalat(cek.error);return toast(cek.error)}
  setSedang(true);
  try{
   await api.panggil("ajukan",cek.payload);
   toast("Pengajuan terkirim (DIAJUKAN).");
   setTujuan("");
   setReqId(buatRequestId());
   ulangList();
  }catch(err){
   if(err?.status===409){
    const pesan="Tiket duplikat (409). Periksa daftar status pengajuan sebelum membuat tiket baru.";
    setGalat(pesan);toast(pesan);ulangList();
   }else{
    const pesan=err?.message||"Gagal mengirim pengajuan.";
    setGalat(pesan);toast(pesan);
   }
  }finally{
   setSedang(false);
  }
 };

 const d=sim.data;
 return <><H>Pinjaman KTA</H>
  <form onSubmit={kirim}>
   <Card>
    <Field label="Plafon pinjaman (Rp)" type="number" min="1" value={plafon} onChange={e=>setPlafon(e.target.value)} disabled={sedang}/>
    <div className="mb-2"><Muted>Pilih tenor</Muted></div>
    <Seg items={TENOR_SIMULASI.map(x=>x+" bln")} value={TENOR_SIMULASI.indexOf(tenor)} onChange={i=>setTenor(TENOR_SIMULASI[i])}/>
    <label className="mt-2 block text-[10px] text-slate-500">Metode pencairan
     <select value={metode} onChange={e=>setMetode(e.target.value)} disabled={sedang} className="mb-2 mt-1 w-full rounded-lg border bg-white p-2.5 text-[13px]">
      {METODE_PENCAIRAN.map(m=><option key={m} value={m}>{m}</option>)}
     </select>
    </label>
    <Field label="Tujuan pinjaman" placeholder="mis. Renovasi rumah" value={tujuan} onChange={e=>setTujuan(e.target.value)} disabled={sedang}/>
   </Card>

   {sim.status==="memuat"&&<Card><Muted>Menghitung simulasi terbaru...</Muted></Card>}
   {sim.status==="gagal"&&<Card><div className="text-xs text-red-700">{sim.error}</div></Card>}
   {sim.status==="sukses"&&d&&<Card>
    {d.flag_plafon_khusus&&<div className="mb-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Peringatan: plafon di atas Rp30.000.000 (flag plafon khusus).</div>}
    {[
     ["Pokok per bulan",d.pokok_bulanan??d.pokok],
     ["Jasa per bulan",d.jasa_bulanan??d.jasa],
     ["Total angsuran",d.total_angsuran??d.angsuran],
     ["Potongan SWKP",d.swkp_nominal??d.swkp],
     ["Dana cair bersih",d.dana_bersih??d.bersih],
    ].map(([a,b])=><Row key={a}><span>{a}</span><b>{rp(Number(b)||0)}</b></Row>)}
   </Card>}

   {galat&&<div className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{galat}</div>}
   <Btn type="submit" disabled={sedang||sim.status!=="sukses"}>{sedang?"Mengirim...":"Kirim pengajuan"}</Btn>
  </form>

  <H>Status pengajuan</H>
  {stList==="memuat"&&<Card><Muted>Memuat pengajuan...</Muted></Card>}
  {stList!=="memuat"&&mine.length===0&&<Card><Muted>Belum ada pengajuan.</Muted></Card>}
  {mine.map(a=><Card key={a.id_pinjaman}>
   <Row>
    <div><b>{a.id_pinjaman}</b><div><Muted>{rp(Number(a.plafon)||0)} · {a.tenor_bulan} bln</Muted></div></div>
    <Tag t={a.status_pinjaman==="DITOLAK"?"bad":a.status_pinjaman==="LUNAS"||a.status_pinjaman==="AKTIF"?"ok":"warn"}>{LABEL_STATUS_PINJAMAN[a.status_pinjaman]||a.status_pinjaman}</Tag>
   </Row>
   {a.catatan_penolakan&&<div className="mt-1 rounded-lg bg-red-50 p-2 text-xs text-red-700">{a.catatan_penolakan}</div>}
  </Card>)}
 </>}

export function Simpanan(){
 const {status,data,error,ulang}=useBaca(()=>muatSemuaSimpanan(api),[]);
 const baris=Array.isArray(data)?data:[];
 const saldo=hitungSaldoPerJenis(baris);
 const urutTerbaru=[...baris].reverse();

 return <><H>Simpanan saya</H>
  {status==="memuat"&&<Card><Muted>Memuat saldo dan riwayat simpanan...</Muted></Card>}
  {status==="gagal"&&<Card><div className="text-xs text-red-700">{error?.message||"Gagal memuat simpanan."}</div><Btn v="line" onClick={ulang}>Muat ulang</Btn></Card>}
  <Card>
   <Muted>Anggota hanya memiliki akses baca. Saldo dihitung dari seluruh halaman transaksi (nominal × arah).</Muted>
   {JENIS_SIMPANAN.map(j=><div key={j} className="mt-1.5 border-t pt-1.5 first:border-t-0 first:pt-0">
    <Row>
     <div><b>{LABEL_JENIS_SIMPANAN[j]}</b><div><Muted>{ATURAN_PELEPASAN_SIMPANAN[j]}</Muted></div></div>
     <b>{rp(saldo[j]||0)}</b>
    </Row>
   </div>)}
  </Card>
  <H>Riwayat transaksi</H>
  {status!=="memuat"&&status!=="gagal"&&urutTerbaru.length===0&&<Card><Muted>Belum ada transaksi simpanan tercatat.</Muted></Card>}
  {urutTerbaru.map(r=><Card key={r.id_simpanan}>
   <Row>
    <div><b>{LABEL_JENIS_SIMPANAN[r.jenis_simpanan]||r.jenis_simpanan}</b><div><Muted>{r.bukti||"—"} · {r.created_at?new Date(r.created_at).toLocaleDateString("id-ID"):""}</Muted></div></div>
    <div className="text-right">
     <b>{Number(r.arah)>=0?"+":"-"}{rp(Math.abs(Number(r.nominal)||0))}</b>
     <div><Tag t={r.terkunci?"warn":"ok"}>{r.terkunci?"Terkunci":"Bebas"}</Tag></div>
    </div>
   </Row>
  </Card>)}
 </>}

export function Riwayat(){const {s,u,bayar}=useMe(),[f,setF]=useState(0),ls=s.loans.filter(l=>l.u===u);
 return <><H>Riwayat angsuran</H><Seg items={["Semua","Lunas","Belum"]} value={f} onChange={setF}/>
  {ls.length===0&&<Card><Muted>Belum ada angsuran. Jadwal muncul setelah pinjaman dicairkan.</Muted></Card>}
  {ls.map(l=>{const nx=l.jadwal.find(j=>!j.paid);
   return <Card key={l.no}><Row><b>{l.no}</b><Muted>{rp(l.tot)} / bulan</Muted></Row>
    {l.jadwal.filter(j=>f===0||(f===1?j.paid:!j.paid)).map(j=><Row key={j.n}><div>Cicilan {j.n}<div><Muted>{j.due}</Muted></div></div><Tag t={j.paid?"ok":"warn"}>{j.paid?"Lunas":"Belum lunas"}</Tag></Row>)}
    {nx&&<Btn v="line" onClick={()=>bayar(l.no)}>Bayar cicilan {nx.n} (simulasi)</Btn>}</Card>})}</>}

export function Profil(){const {s,me,setJt,logout,toast}=useMe(),r=useRouter(),[d,setD]=useState(s.jt);
 return <><H>Profil saya</H><Card>{[["Nama",me.n],["Kategori",me.k],["Unit kerja",me.unit],["Rekening","****8821"],["Tanggal jatuh tempo",s.jt]].map(([a,b])=><Row key={a}><Muted>{a}</Muted><b>{b}</b></Row>)}</Card>
  <Btn onClick={()=>toast("Ubah rekening diajukan")}>Ubah rekening</Btn>
  <H>Ubah jatuh tempo</H><Card><input type="number" min="1" max="28" value={d} onChange={e=>setD(+e.target.value)} className="w-full rounded-lg border p-2.5"/><Muted>Dipakai untuk jadwal angsuran pinjaman berikutnya (1–28).</Muted>
  <Btn onClick={()=>{if(!Number.isInteger(d)||d<1||d>28)return toast("Tanggal harus bilangan bulat 1–28");setJt(d);toast("Tanggal disimpan")}}>Simpan tanggal</Btn></Card>
  <Btn v="bad" onClick={()=>{logout();r.push("/")}}>Keluar</Btn></>}
