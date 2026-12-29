"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { HOME } from "@/lib/nav";
import Shell from "@/components/Shell";
import {
  Beranda,
  Ajukan,
  Simpanan,
  Riwayat,
  Profil,
} from "@/modules/simpan-pinjam/Anggota";
import { Approval } from "@/modules/approval/Approval";
import { Mutasi, Tagihan } from "@/modules/rekonsiliasi/Rekon";
import {
  Kas,
  Laporan,
  Npl,
  Tarif,
  ProfilStaf,
} from "@/modules/analitik/Analitik";
import { Keanggotaan } from "@/modules/auth/Keanggotaan";
const SCREENS = {
  anggota: {
    beranda: Beranda,
    ajukan: Ajukan,
    simpanan: Simpanan,
    riwayat: Riwayat,
    profil: Profil,
  },
  pengelola: {
    kas: Kas,
    anggota: Keanggotaan,
    analisis: () => <Approval stage={0} />,
    mutasi: Mutasi,
    tagihan: Tagihan,
    profil: ProfilStaf,
  },
  pengurus: {
    kas: Kas,
    persetujuan: () => <Approval stage={1} />,
    tarif: Tarif,
    laporan: Laporan,
    profil: ProfilStaf,
  },
  pengawas: {
    kas: Kas,
    validasi: () => <Approval stage={2} />,
    npl: Npl,
    laporan: Laporan,
    profil: ProfilStaf,
  },
};
export default function RoleTabClient() {
  const { role, tab } = useParams(),
    { s, ready } = useStore(),
    r = useRouter();
  const redirectLainnya = role === "pengelola" && tab === "lainnya";
  const ok = ready && !redirectLainnya && s.session?.role === role && SCREENS[role]?.[tab];
  useEffect(() => {
    if (ready && redirectLainnya) {
      r.replace(s.session?.role === "pengelola" ? "/pengelola/profil" : "/staf");
      return;
    }
    if (ready && !ok)
      r.replace(
        s.session
          ? `/${s.session.role}/${HOME[s.session.role]}`
          : role === "anggota"
            ? "/"
            : "/staf",
      );
  }, [ready, ok, redirectLainnya, r, role, s.session]);
  if (!ok) return null;
  const Screen = SCREENS[role][tab];
  return (
    <Shell role={role} tab={tab}>
      <Screen />
    </Shell>
  );
}
