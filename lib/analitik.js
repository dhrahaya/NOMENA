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

export const LABEL_KLASTER = ["TINGGI", "SEDANG", "RENDAH", "Belum dinilai"];

export function nadaKlaster(label) {
 if (label === "RENDAH") return "ok";
 if (label === "TINGGI") return "bad";
 return "warn";
}

export function hitungDistribusiKlaster(anggota = []) {
 const jumlah = { RENDAH: 0, SEDANG: 0, TINGGI: 0, "Belum dinilai": 0 };
 for (const row of anggota) {
  const k = row?.klaster_risiko && row.klaster_risiko in jumlah ? row.klaster_risiko : "Belum dinilai";
  jumlah[k]++;
 }
 const total = anggota.length;
 const persen = Object.fromEntries(
  Object.entries(jumlah).map(([k, v]) => [k, total > 0 ? Math.round((v / total) * 100) : 0]),
 );
 return { jumlah, persen, total };
}

export function filterAnggotaKlaster(anggota = [], { label = "SEMUA", q = "" } = {}) {
 const kata = String(q || "").trim().toLowerCase();
 return anggota.filter((row) => {
  const k = row?.klaster_risiko ?? "Belum dinilai";
  if (label && label !== "SEMUA" && k !== label) return false;
  if (!kata) return true;
  return [row?.nama_lengkap, row?.nip_nik, row?.unit_kerja, row?.id_anggota]
   .filter(Boolean)
   .some((v) => String(v).toLowerCase().includes(kata));
 });
}

export function hitungTrenKlaster(riwayat = []) {
 const perPeriode = new Map();
 for (const row of riwayat) {
  const periode = String(row?.periode || "");
  if (!periode) continue;
  if (!perPeriode.has(periode)) {
   perPeriode.set(periode, { periode, RENDAH: 0, SEDANG: 0, TINGGI: 0, total: 0 });
  }
  const bucket = perPeriode.get(periode);
  if (row?.klaster in bucket) bucket[row.klaster]++;
  bucket.total++;
 }
 return Array.from(perPeriode.values()).sort((a, b) => b.periode.localeCompare(a.periode));
}

function tabelBelumTersedia(err) {
 const msg = String(err?.message || "");
 return err?.status === 404 || /klaster_(hasil|riwayat)|does not exist|schema cache/i.test(msg);
}

async function bacaSemua(api, tabel, kolom, urut, naik = true, ukuran = 100) {
 const hasil = [];
 for (let dari = 0; ; dari += ukuran) {
  const rows = await api.baca(tabel, kolom, { dari, sampai: dari + ukuran - 1, urut, naik });
  if (!Array.isArray(rows) || rows.length === 0) break;
  hasil.push(...rows);
  if (rows.length < ukuran) break;
 }
 return hasil;
}

export async function muatDataKlaster(api) {
 const anggotaRaw = await bacaSemua(
  api,
  "anggota",
  ["id_anggota", "nama_lengkap", "nip_nik", "unit_kerja", "kategori_anggota", "aktif", "peran_sistem", "klaster_risiko"],
  "id_anggota",
  true,
 );
 const anggotaAktif = anggotaRaw.filter((row) => row?.aktif && row?.peran_sistem === "ANGGOTA");

 let detailRows = [];
 let detailTersedia = true;
 try {
  detailRows = await bacaSemua(
   api,
   "klaster_hasil",
   ["id_anggota", "klaster", "klaster_awal", "rasio_telat", "frekuensi_kredit", "saldo_sukarela", "skor_risiko", "alasan", "dihitung_pada"],
   "id_anggota",
   true,
  );
 } catch (err) {
  if (!tabelBelumTersedia(err)) throw err;
  detailTersedia = false;
 }

 let riwayatRows = [];
 try {
  const rows = await api.baca(
   "klaster_riwayat",
   ["id", "periode", "id_anggota", "klaster", "skor_risiko"],
   { dari: 0, sampai: 999, urut: "id", naik: false },
  );
  riwayatRows = Array.isArray(rows) ? rows : [];
 } catch (err) {
  if (!tabelBelumTersedia(err)) throw err;
 }

 const detailMap = new Map(detailRows.map((d) => [d.id_anggota, d]));
 const urutanRisiko = { TINGGI: 0, SEDANG: 1, RENDAH: 2, "Belum dinilai": 3 };
 const anggota = anggotaAktif
  .map((a) => ({ ...a, detail: detailMap.get(a.id_anggota) || null }))
  .sort((a, b) => {
   const ka = urutanRisiko[a.klaster_risiko ?? "Belum dinilai"] ?? 3;
   const kb = urutanRisiko[b.klaster_risiko ?? "Belum dinilai"] ?? 3;
   if (ka !== kb) return ka - kb;
   const sa = Number(a.detail?.skor_risiko ?? -1);
   const sb = Number(b.detail?.skor_risiko ?? -1);
   if (sb !== sa) return sb - sa;
   return String(a.nama_lengkap || "").localeCompare(String(b.nama_lengkap || ""));
  });

 let terakhirDihitung = null;
 for (const d of detailRows) {
  if (d?.dihitung_pada && (!terakhirDihitung || d.dihitung_pada > terakhirDihitung)) {
   terakhirDihitung = d.dihitung_pada;
  }
 }

 const { jumlah, persen, total } = hitungDistribusiKlaster(anggota);
 const tren = hitungTrenKlaster(riwayatRows);
 return { jumlah, persen, total, anggota, detailTersedia, terakhirDihitung, tren };
}

export async function distribusi(api){
 const jumlah={RENDAH:0,SEDANG:0,TINGGI:0,"Belum dinilai":0};
 for(let dari=0;;dari+=100){
  const rows=await api.baca("anggota",["id_anggota","aktif","peran_sistem","klaster_risiko"],{dari,sampai:dari+99});
  for(const row of rows) if(row.aktif && row.peran_sistem==="ANGGOTA") jumlah[row.klaster_risiko??"Belum dinilai"]++;
  if(rows.length<100)return jumlah;
 }
}
