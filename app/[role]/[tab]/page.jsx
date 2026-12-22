"use client";
import {useEffect} from "react";
import {useParams,useRouter} from "next/navigation";
import {useStore} from "@/lib/store";
import Shell from "@/components/Shell";
import {Beranda,Ajukan,Simpanan,Riwayat,Profil} from "@/modules/simpan-pinjam/Anggota";
import {Approval} from "@/modules/approval/Approval";
import {Mutasi,Tagihan} from "@/modules/rekonsiliasi/Rekon";
import {Kas,Laporan,Npl,Audit,Tarif,Lainnya} from "@/modules/analitik/Analitik";
import {Keanggotaan} from "@/modules/auth/Keanggotaan";
const SCREENS={
 anggota:{beranda:Beranda,ajukan:Ajukan,simpanan:Simpanan,riwayat:Riwayat,profil:Profil},
 pengelola:{kas:Kas,anggota:Keanggotaan,analisis:()=><Approval stage={0}/>,mutasi:Mutasi,tagihan:Tagihan,lainnya:Lainnya},
 pengurus:{kas:Kas,persetujuan:()=><Approval stage={1}/>,tarif:Tarif,laporan:Laporan},
 pengawas:{kas:Kas,validasi:()=><Approval stage={2}/>,npl:Npl,laporan:Laporan,audit:Audit}};
export default function Page(){
 const {role,tab}=useParams(),{s,ready}=useStore(),r=useRouter();
 const ok=ready&&s.session?.role===role&&SCREENS[role]?.[tab];
 useEffect(()=>{if(ready&&!ok)r.replace(s.session?`/${s.session.role}/${s.session.role==="anggota"?"beranda":"kas"}`:role==="anggota"?"/":"/staf")},[ready,ok,r,role,s.session]);
 if(!ok)return null;const Screen=SCREENS[role][tab];
 return <Shell role={role} tab={tab}><Screen/></Shell>}
