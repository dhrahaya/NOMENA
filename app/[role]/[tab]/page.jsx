import {NAV} from "@/lib/nav";
import RoleTabClient from "./RoleTabClient";
export function generateStaticParams(){
 return Object.entries(NAV).flatMap(([role,tabs])=>tabs.map(([tab])=>({role,tab})));
}
export default function Page(){return <RoleTabClient/>}
