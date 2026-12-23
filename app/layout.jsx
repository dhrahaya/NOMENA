import "./globals.css";
import {Poppins} from "next/font/google";
import {Providers} from "@/lib/store";
const f=Poppins({subsets:["latin"],weight:["400","500","600","700"],variable:"--font"});
export const metadata={title:"NOMENA",description:"Simpan pinjam Koperasi Karyawan PLN Semarang",manifest:"/NOMENA/manifest.json"};
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#0a6aa6"};
export default function Root({children}){return <html lang="id" className={f.variable}><body className="font-sans"><div className="mx-auto min-h-dvh max-w-[430px] bg-slate-50"><Providers>{children}</Providers></div></body></html>}
