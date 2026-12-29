import {NAV} from "@/lib/nav";
import RoleTabClient from "./RoleTabClient";
export function generateStaticParams(){
 const params=Object.entries(NAV).flatMap(([role,tabs])=>tabs.map(([tab])=>({role,tab})));
 // Pertahankan rute lama /pengelola/lainnya agar mengarahkan ke /pengelola/profil.
 return [...params,{role:"pengelola",tab:"lainnya"}];
}
export default function Page(){return <RoleTabClient/>}
