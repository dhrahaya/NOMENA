"use client";
import {useState} from "react";
import {api,simpanUnduhan,useBaca} from "@/lib/api";
import {FORMAT_TAGIHAN,CONTOH_HEADER_MUTASI,KOLOM_MUTASI_BANK,periodeBulanIni,validasiTagihan,namaBerkasTagihan,validasiBerkasMutasi,validasiKoreksiMutasi} from "@/lib/rekonsiliasi";
import {useStore} from "@/lib/store";
import {Card,Row,Muted,Tag,Btn,H,Field,rp} from "@/components/ui";
export function Mutasi(){const {toast}=useStore();
 return <><H>Rekonsiliasi mutasi bank</H><Btn onClick={()=>toast("Mutasi diunggah (CSV/XLSX)")}>Unggah CSV/XLSX</Btn>
  <div className="mt-2 grid grid-cols-2 gap-2"><Card><Muted>Cocok</Muted><div><b>128</b></div></Card><Card><Muted>Selisih</Muted><div><b>3</b></div></Card></div>
  {[["2-ref-304","Cocok","ok"],["2-ref-553","Selisih","warn"],["Tanpa identitas","Tidak dikenal","bad"]].map(([a,b,t])=><Card key={a}><Row><span>{a}</span><Tag t={t}>{b}</Tag></Row></Card>)}
  <Btn v="line" onClick={()=>toast("Dikirim untuk rekonsiliasi")}>Rekonsiliasi</Btn></>}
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
