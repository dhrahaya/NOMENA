"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useStore} from "@/lib/store";
import {api,useBaca} from "@/lib/api";
import {TENOR_SIMULASI,METODE_PENCAIRAN,LABEL_STATUS_PINJAMAN,buatRequestId,validasiSimulasi,validasiAjukan,muatPinjaman,muatSemuaAngsuran,hitungPengingatTenggat} from "@/lib/pinjaman";
import {JENIS_SIMPANAN,LABEL_JENIS_SIMPANAN,ATURAN_PELEPASAN_SIMPANAN,hitungSaldoPerJenis,muatSemuaSimpanan} from "@/lib/simpanan";
import {Card,Row,Muted,Tag,Btn,H,Hero,Seg,Field,rp} from "@/components/ui";

export function Beranda(){
 const {status:stSaya,data:saya}=useBaca(()=>api.panggil("saya"),[]);
 const {status:stSimp,data:simpData}=useBaca(()=>muatSemuaSimpanan(api),[]);
 const {status:stPinj,data:pinjData}=useBaca(()=>muatPinjaman(api),[]);
 const {status:stAng,data:angData,error:errAng,ulang:ulangAng}=useBaca(()=>muatSemuaAngsuran(api),[]);
 const {status:stNotif,data:notifData}=useBaca(()=>api.baca("notifikasi",["id_notifikasi:id","pesan","created_at:waktu"],{dari:0,sampai:19,urut:"id",naik:false}),[]);
 const saldo=hitungSaldoPerJenis(Array.isArray(simpData)?simpData:[]);
 const totalSimpanan=Object.values(saldo).reduce((a,b)=>a+(Number(b)||0),0);
 const ls=Array.isArray(pinjData)?pinjData:[];
 const pengingat=hitungPengingatTenggat(Array.isArray(angData)?angData:[]);
 const ns=Array.isArray(notifData)?notifData:[];
 return <><Hero small="Total simpanan" big={stSimp==="memuat"?"Memuat...":rp(totalSimpanan)} note={stSaya==="memuat"?"Memuat profil...":`${saya?.nama_lengkap||"Anggota"} · ${saya?.aktif?"Aktif":"Nonaktif"}`}/>
  {stAng==="gagal"&&<Card><div className="text-xs text-red-700">{errAng?.message||"Gagal memuat jadwal tenggat pembayaran."}</div><Btn v="line" onClick={ulangAng}>Muat ulang</Btn></Card>}
  {pengingat.length>0&&<>
   <H>Pengingat tenggat pembayaran</H>
   {pengingat.map(p=><Card key={p.id_angsuran} className={p.nada==="bad"?"border-red-200 bg-red-50":"border-amber-200 bg-amber-50"}>
    <Row><b>{p.id_pinjaman} · Cicilan {p.cicilan_ke}</b><Tag t={p.nada}>{p.label}</Tag></Row>
    <Row><Muted>Jatuh tempo {p.jatuh_tempo}</Muted><b>{rp(p.total)}</b></Row>
    <Link href="/anggota/riwayat" className="mt-1 inline-block text-[11px] font-semibold text-brand underline">Lihat riwayat angsuran</Link>
   </Card>)}
  </>}
  {stPinj==="memuat"&&<Card><Muted>Memuat pinjaman...</Muted></Card>}
  {stPinj!=="memuat"&&ls.length===0&&<Card><Muted>Belum ada pinjaman aktif.</Muted></Card>}
  {ls.map(l=><Card key={l.id_pinjaman}>
   <Row><b>{l.id_pinjaman}</b><Tag t={l.status_pinjaman==="DITOLAK"||l.status_pinjaman==="MENUNGGAK"?"bad":l.status_pinjaman==="LUNAS"||l.status_pinjaman==="AKTIF"?"ok":"warn"}>{LABEL_STATUS_PINJAMAN[l.status_pinjaman]||l.status_pinjaman}</Tag></Row>
   <Row><Muted>Plafon / Tenor</Muted><b>{rp(Number(l.plafon)||0)} · {l.tenor_bulan} bln</b></Row>
   <Row><Muted>Dana bersih</Muted><b>{rp(Number(l.dana_bersih)||0)}</b></Row>
  </Card>)}
  <Link href="/anggota/ajukan" className="mt-2 block w-full rounded-lg border border-brand bg-brand py-2.5 text-center text-sm font-semibold text-white">Ajukan pinjaman</Link>
  <H>Pemberitahuan</H>
  {stNotif==="memuat"&&<Card><Muted>Memuat pemberitahuan...</Muted></Card>}
  {stNotif!=="memuat"&&ns.length===0&&<Card><Muted>Belum ada pemberitahuan.</Muted></Card>}
  {ns.map(n=><Card key={n.id_notifikasi}><div>{typeof n.pesan==="string"?n.pesan:n.pesan?.status?"Pinjaman "+n.pesan.pinjaman+" · "+n.pesan.status:"Mutasi "+n.pesan?.periode+" · Wajib "+rp(Number(n.pesan?.wajib)||0)+" · Angsuran "+rp(Number(n.pesan?.angsuran)||0)}</div><Muted>{n.created_at?new Date(n.created_at).toLocaleString("id-ID"):""}</Muted></Card>)}
 </>}

export function Ajukan(){
 const {toast}=useStore();
 const [plafon,setPlafon]=useState("");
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
  const seq=++seqRef.current;
  if(!plafon){setSim({status:"idle",data:null,error:null});return}
  const cek=validasiSimulasi({plafon,tenor});
  if(!cek.ok){setSim({status:"gagal",data:null,error:cek.error});return}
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
     ["Total angsuran",Number(d.pokok)+Number(d.jasa)],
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

export function Riwayat(){
 const [f,setF]=useState(0);
 const {status:stP,data:pData,error:errP,ulang:ulangP}=useBaca(()=>muatPinjaman(api),[]);
 const {status:stA,data:aData}=useBaca(()=>api.baca("angsuran",["id_angsuran","id_pinjaman","cicilan_ke:angsuran_ke","jatuh_tempo:tgl_jatuh_tempo","pokok","jasa","status_bayar","tgl_bayar"],{dari:0,sampai:99,urut:"id_angsuran",naik:true}),[]);
 const ls=Array.isArray(pData)?pData:[];
 const angs=Array.isArray(aData)?aData:[];
 return <><H>Riwayat pinjaman & angsuran</H><Seg items={["Semua","Lunas","Belum"]} value={f} onChange={setF}/>
  {stP==="memuat"&&<Card><Muted>Memuat riwayat...</Muted></Card>}
  {stP==="gagal"&&<Card><div className="text-xs text-red-700">{errP?.message||"Gagal memuat riwayat."}</div><Btn v="line" onClick={ulangP}>Muat ulang</Btn></Card>}
  {stP!=="memuat"&&stP!=="gagal"&&ls.length===0&&<Card><Muted>Belum ada pinjaman maupun angsuran tercatat.</Muted></Card>}
  {ls.map(l=>{
   const jadwal=angs.filter(j=>j.id_pinjaman===l.id_pinjaman&&(f===0||(f===1?(j.status_bayar==="LUNAS"):!(j.status_bayar==="LUNAS"))));
   return <Card key={l.id_pinjaman}>
    <Row><b>{l.id_pinjaman}</b><Tag t={l.status_pinjaman==="DITOLAK"||l.status_pinjaman==="MENUNGGAK"?"bad":l.status_pinjaman==="LUNAS"||l.status_pinjaman==="AKTIF"?"ok":"warn"}>{LABEL_STATUS_PINJAMAN[l.status_pinjaman]||l.status_pinjaman}</Tag></Row>
    <Row><Muted>Plafon / SWKP / Dana bersih</Muted><span className="text-xs">{rp(Number(l.plafon)||0)} / {rp(Number(l.swkp_nominal)||0)} / {rp(Number(l.dana_bersih)||0)}</span></Row>
    {l.catatan_penolakan&&<div className="my-1 rounded-lg bg-red-50 p-2 text-xs text-red-700">{l.catatan_penolakan}</div>}
    {stA!=="memuat"&&jadwal.length===0&&<Muted>Belum ada jadwal angsuran yang cocok.</Muted>}
    {jadwal.map(j=><Row key={j.id_angsuran}>
     <div>Cicilan {j.cicilan_ke}<div><Muted>{j.jatuh_tempo||"—"} · {rp((Number(j.pokok)||0)+(Number(j.jasa)||0))}{j.tgl_bayar?` · Dibayar ${j.tgl_bayar}`:""}</Muted></div></div>
     <Tag t={(j.status_bayar==="LUNAS")?"ok":"warn"}>{(j.status_bayar==="LUNAS")?"Lunas":"Belum lunas"}</Tag>
    </Row>)}
   </Card>;
  })}
 </>}

export function Profil(){
 const {logout,toast}=useStore(),r=useRouter();
 const {status,data:saya,ulang}=useBaca(()=>api.panggil("saya"),[]);
 const [d,setD]=useState(25);
 const [sedang,setSedang]=useState(false);
 useEffect(()=>{if(saya)setD(saya.tgl_jatuh_tempo_pilih??25)},[saya]);
 const simpanTanggal=async()=>{
  const tgl=Number(d);
  if(!Number.isInteger(tgl)||tgl<1||tgl>28)return toast("Tanggal harus bilangan bulat 1–28");
  if(sedang)return;
  setSedang(true);
  try{
   await api.panggil("tanggal",{tanggal:tgl});
   toast("Tanggal jatuh tempo disimpan.");
   ulang();
  }catch(err){
   toast(err?.message||"Gagal mengubah tanggal (mungkin ada tiket berjalan).");
  }finally{
   setSedang(false);
  }
 };
 return <><H>Profil saya</H>
  {status==="memuat"&&<Card><Muted>Memuat profil...</Muted></Card>}
  <Card>{[
   ["Nama",saya?.nama_lengkap||"—"],
   ["NIP / NIK",saya?.nip_nik||"—"],
   ["Kategori",saya?.kategori_anggota||"—"],
   ["Unit kerja",saya?.unit_kerja||"—"],
   ["Status",saya?.aktif?"Aktif":"Nonaktif"],
   ["Tanggal jatuh tempo",saya?.tgl_jatuh_tempo_pilih??25],
  ].map(([a,b])=><Row key={a}><Muted>{a}</Muted><b>{b}</b></Row>)}</Card>
  <H>Ubah jatuh tempo</H><Card>
   <input type="number" min="1" max="28" value={d} onChange={e=>setD(e.target.value)} disabled={sedang} className="w-full rounded-lg border p-2.5"/>
   <Muted>Hanya dapat diubah saat tidak ada tiket pinjaman berjalan (1–28).</Muted>
   <Btn disabled={sedang} onClick={simpanTanggal}>{sedang?"Menyimpan...":"Simpan tanggal"}</Btn>
  </Card>
  <Btn v="bad" onClick={()=>{logout();r.push("/")}}>Keluar</Btn></>}
