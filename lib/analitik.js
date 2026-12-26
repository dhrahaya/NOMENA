export function periodeValid(mulai, akhir) {
  const valid = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
  return valid(mulai) && valid(akhir) && mulai <= akhir && Date.parse(akhir)-Date.parse(mulai)<=366*86400000;
}

export function triwulan() {
  const akhir = new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Jakarta"});
  const bulan = Math.floor((Number(akhir.slice(5,7))-1)/3)*3+1;
  return {mulai:akhir.slice(0,5)+String(bulan).padStart(2,"0")+"-01", akhir};
}

export function ringkas(data) {
  const arus = data.arus ?? [];
  const total = key => arus.reduce((sum,row)=>sum+Number(row[key]),0);
  return {saldo:Number(data.saldo_kas), masuk:total("masuk"), keluar:total("keluar"),
    arus, simpanan:data.simpanan ?? {}, npl:data.npl_saat_ini ?? []};
}

export async function ekspor(api, simpan, periode, format) {
  if (!periodeValid(periode.mulai,periode.akhir) || !["pdf","xlsx","csv"].includes(format)) throw Error("Periode atau format tidak valid");
  const file = await api.unduh("dashboard",{...periode,format});
  simpan(file, "RAT-"+periode.mulai+"-"+periode.akhir+"."+format);
}

export async function audit(api,role,page){
 if(!["pengelola","pengurus","pengawas"].includes(role)) throw Error("Akses ditolak");
 const dari=page*20;
 const rows=await api.baca("audit_log",["id_log","tabel_terdampak","waktu_kejadian"],{dari,sampai:dari+20,urut:"id_log",naik:false});
 return {rows:rows.slice(0,20),next:rows.length>20};
}

export async function klaster(api,role){
 if(role!=="pengelola") throw Error("Akses ditolak");
 return api.panggil("klaster");
}

export async function distribusi(api){
 const jumlah={RENDAH:0,SEDANG:0,TINGGI:0,"Belum dinilai":0};
 for(let dari=0;;dari+=100){
  const rows=await api.baca("anggota",["id_anggota","aktif","peran_sistem","klaster_risiko"],{dari,sampai:dari+99});
  for(const row of rows) if(row.aktif && row.peran_sistem==="ANGGOTA") jumlah[row.klaster_risiko??"Belum dinilai"]++;
  if(rows.length<100)return jumlah;
 }
}
