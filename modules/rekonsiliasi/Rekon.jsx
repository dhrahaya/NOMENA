"use client";
import {useStore} from "@/lib/store";
import {Card,Row,Muted,Tag,Btn,H,Field} from "@/components/ui";
export function Mutasi(){const {toast}=useStore();
 return <><H>Rekonsiliasi mutasi bank</H><Btn onClick={()=>toast("Mutasi diunggah (CSV/XLSX)")}>Unggah CSV/XLSX</Btn>
  <div className="mt-2 grid grid-cols-2 gap-2"><Card><Muted>Cocok</Muted><div><b>128</b></div></Card><Card><Muted>Selisih</Muted><div><b>3</b></div></Card></div>
  {[["2-ref-304","Cocok","ok"],["2-ref-553","Selisih","warn"],["Tanpa identitas","Tidak dikenal","bad"]].map(([a,b,t])=><Card key={a}><Row><span>{a}</span><Tag t={t}>{b}</Tag></Row></Card>)}
  <Btn v="line" onClick={()=>toast("Dikirim untuk rekonsiliasi")}>Rekonsiliasi</Btn></>}
export function Tagihan(){const {s,toast}=useStore();
 return <><H>Tagihan auto-debit</H><Field label="Periode" value="Desember 2026" readOnly/><Field label="Tanggal jatuh tempo" value={s.jt} readOnly/>
  <Card><Row><span>Anggota</span><b>116</b></Row><Row><span>Total tagihan</span><b>Rp 87,5 jt</b></Row></Card>
  <Btn onClick={()=>toast("File auto-debit dibuat")}>Ekspor ACS</Btn><p><Muted>Cron otomatis berjalan tanggal 25 dan akhir bulan.</Muted></p></>}
