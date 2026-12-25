"use client";
import {useState} from "react";
import {api,simpanUnduhan,useBaca} from "@/lib/api";
import {FORMAT_TAGIHAN,CONTOH_HEADER_MUTASI,KOLOM_MUTASI_BANK,periodeBulanIni,validasiTagihan,namaBerkasTagihan,validasiBerkasMutasi,validasiKoreksiMutasi} from "@/lib/rekonsiliasi";
import {useStore} from "@/lib/store";
import {Card,Row,Muted,Tag,Btn,H,Field,rp} from "@/components/ui";
export function Mutasi(){
 const {toast}=useStore();
 const [file,setFile]=useState(null);
 const [sedang,setSedang]=useState(false);
 const [galat,setGalat]=useState("");
 const [koreksiId,setKoreksiId]=useState(null);
 const [fk,setFk]=useState({alasan:"",nip_nik:"",rekening:"",periode:periodeBulanIni()});
 const {status,data,error,ulang}=useBaca(()=>api.baca("mutasi_bank",KOLOM_MUTASI_BANK,{dari:0,sampai:99,urut:"id_mutasi",naik:false}),[]);
 const baris=Array.isArray(data)?data:[];
 const hitung=st=>baris.filter(r=>r.status===st).length;

 const unggah=async e=>{
  e.preventDefault();
  if(sedang)return;
  setGalat("");
  const cek=validasiBerkasMutasi(file);
  if(!cek.ok){setGalat(cek.error);return toast(cek.error)}
  setSedang(true);
  try{
   const form=new FormData();
   form.append("file",file);
   await api.unggah(form);
   toast("Batch mutasi bank berhasil diimpor.");
   setFile(null);
   ulang();
  }catch(err){
   const pesan=err?.message||"Impor mutasi dibatalkan karena error.";
   setGalat(pesan);
   toast(pesan);
  }finally{
   setSedang(false);
  }
 };

 const kirimKoreksi=async(e,m)=>{
  e.preventDefault();
  if(sedang)return;
  setGalat("");
  const cek=validasiKoreksiMutasi({id_mutasi:m.id_mutasi,status:m.status,...fk});
  if(!cek.ok){setGalat(cek.error);return toast(cek.error)}
  setSedang(true);
  try{
   await api.panggil("impor",cek.payload);
   toast("Koreksi anomali berhasil diproses.");
   setKoreksiId(null);
   setFk({alasan:"",nip_nik:"",rekening:"",periode:periodeBulanIni()});
   ulang();
  }catch(err){
   const pesan=err?.message||"Gagal mengoreksi anomali.";
   setGalat(pesan);
   toast(pesan);
  }finally{
   setSedang(false);
  }
 };

 return <><H>Rekonsiliasi mutasi bank</H>
  <form onSubmit={unggah}>
   <Card>
    <Muted>Format CSV UTF-8 (koma) atau XLSX satu sheet, maks. 2 MB dan 1.000 baris.</Muted>
    <div className="my-1.5 rounded bg-slate-50 p-2 font-mono text-[10px] text-slate-700">{CONTOH_HEADER_MUTASI}</div>
    <input type="file" accept=".csv,.xlsx" onChange={e=>setFile(e.target.files?.[0]||null)} disabled={sedang} className="mb-2 block w-full text-xs"/>
    {galat&&<div className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{galat}</div>}
    <Btn type="submit" disabled={sedang||!file}>{sedang?"Mengunggah...":"Unggah CSV/XLSX"}</Btn>
   </Card>
  </form>

  <div className="mt-2 grid grid-cols-3 gap-2">
   <Card><Muted>COCOK</Muted><div><b>{hitung("COCOK")}</b></div></Card>
   <Card><Muted>ANOMALI_SELISIH</Muted><div><b>{hitung("ANOMALI_SELISIH")}</b></div></Card>
   <Card><Muted>BELUM_TERIDENTIFIKASI</Muted><div><b>{hitung("BELUM_TERIDENTIFIKASI")}</b></div></Card>
  </div>

  {status==="memuat"&&<Card><Muted>Memuat mutasi bank...</Muted></Card>}
  {status==="gagal"&&<Card><div className="text-xs text-red-700">{error?.message||"Gagal memuat mutasi bank."}</div><Btn v="line" onClick={ulang}>Muat ulang</Btn></Card>}
  {status!=="memuat"&&status!=="gagal"&&baris.length===0&&<Card><Muted>Belum ada data mutasi bank.</Muted></Card>}
  {baris.map(m=><Card key={m.id_mutasi}>
   <Row>
    <div><b>{m.referensi||m.id_mutasi}</b><div><Muted>{m.tanggal||"—"} · {rp(Number(m.nominal)||0)}</Muted></div></div>
    <Tag t={m.status==="COCOK"?"ok":m.status==="ANOMALI_SELISIH"?"warn":"bad"}>{m.status}</Tag>
   </Row>
   {m.status!=="COCOK"&&<div className="mt-1">
    <button type="button" onClick={()=>{setKoreksiId(m.id_mutasi);setFk({alasan:"",nip_nik:m.nip_nik||"",rekening:"",periode:m.periode||periodeBulanIni()})}} className="rounded-lg border border-brand px-3 py-1 text-[11px] text-brand">Koreksi anomali</button>
   </div>}
   {koreksiId===m.id_mutasi&&<form onSubmit={e=>kirimKoreksi(e,m)} className="mt-2 border-t pt-2">
    <Muted>Nilai nominal dan tanggal asli dipertahankan. Hanya pencocokan ulang identitas/periode.</Muted>
    <Field label="Alasan koreksi" placeholder="Alasan pencocokan ulang" value={fk.alasan} onChange={e=>setFk(p=>({...p,alasan:e.target.value}))} disabled={sedang}/>
    <Field label="NIP / NIK" placeholder="ABC123" value={fk.nip_nik} onChange={e=>setFk(p=>({...p,nip_nik:e.target.value}))} disabled={sedang}/>
    <Field label="Nomor rekening (opsional)" placeholder="001234567890" value={fk.rekening} onChange={e=>setFk(p=>({...p,rekening:e.target.value}))} disabled={sedang}/>
    <Field label="Periode (YYYY-MM-01)" value={fk.periode} onChange={e=>setFk(p=>({...p,periode:e.target.value}))} disabled={sedang}/>
    <Btn type="submit" disabled={sedang}>{sedang?"Menyimpan...":"Kirim koreksi"}</Btn>
    <Btn type="button" v="line" disabled={sedang} onClick={()=>setKoreksiId(null)}>Batal</Btn>
   </form>}
  </Card>)}
 </>}
export function Tagihan(){
 const {s,toast}=useStore();
 const isPengelola=s.session?.role==="pengelola";
 const [periode,setPeriode]=useState(()=>periodeBulanIni());
 const [tanggal,setTanggal]=useState(25);
 const [format,setFormat]=useState("xlsx");
 const [sedang,setSedang]=useState(false);
 const [galat,setGalat]=useState("");

 const ekspor=async e=>{
  e.preventDefault();
  if(!isPengelola)return toast("Hanya Pengelola yang dapat mengekspor tagihan auto-debit.");
  if(sedang)return;
  setGalat("");
  const cek=validasiTagihan({periode,tanggal,format});
  if(!cek.ok){setGalat(cek.error);return toast(cek.error)}
  setSedang(true);
  try{
   const data=await api.unduh("tagihan",cek.payload);
   if(data&&typeof data==="object"&&!(data instanceof Blob)&&data.error){
    throw new Error(String(data.error));
   }
   const nama=namaBerkasTagihan(cek.payload);
   simpanUnduhan(data,nama);
   toast(`Berkas ${nama} diunduh.`);
  }catch(err){
   const pesan=err?.message||"Gagal mengekspor tagihan auto-debit.";
   setGalat(pesan);
   toast(pesan);
  }finally{
   setSedang(false);
  }
 };

 return <><H>Tagihan auto-debit</H>
  {!isPengelola?<Card><Muted>Hanya Pengelola yang memiliki akses ekspor tagihan auto-debit.</Muted></Card>
  :<form onSubmit={ekspor}>
   <Card>
    <div className="mb-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
     Peringatan: berkas unduhan memuat nomor rekening anggota. Lindungi berkas dan jangan diunggah ke tempat publik.
    </div>
    <Field label="Periode (YYYY-MM-01)" placeholder="2026-12-01" value={periode} onChange={e=>setPeriode(e.target.value)} disabled={sedang}/>
    <Field label="Tanggal jatuh tempo (1–28)" type="number" min="1" max="28" value={tanggal} onChange={e=>setTanggal(e.target.value)} disabled={sedang}/>
    <label className="block text-[10px] text-slate-500">Format berkas
     <select value={format} onChange={e=>setFormat(e.target.value)} disabled={sedang} className="mb-2 mt-1 w-full rounded-lg border bg-white p-2.5 text-[13px]">
      {FORMAT_TAGIHAN.map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}
     </select>
    </label>
    {galat&&<div className="mb-2 rounded-lg bg-red-50 p-2 text-xs text-red-700">{galat}</div>}
    <Btn type="submit" disabled={sedang}>{sedang?"Membuat berkas...":"Ekspor tagihan"}</Btn>
   </Card>
  </form>}
  <p><Muted>Saldo dihitung ulang saat ekspor. Snapshot tagihan disimpan cron tanggal 25 pukul 05.00 WIB.</Muted></p>
 </>}
