export const rp=n=>"Rp "+Math.round(n).toLocaleString("id-ID");
export const Card=({children,className=""})=><div className={"mb-2.5 rounded-xl border border-slate-200 bg-white p-3 "+className}>{children}</div>;
export const Row=({children})=><div className="flex items-center justify-between gap-2 border-t border-slate-100 py-1.5 first:border-0">{children}</div>;
export const Muted=({children})=><span className="text-[11px] text-slate-500">{children}</span>;
const tone={ok:"bg-green-100 text-green-700",warn:"bg-amber-100 text-amber-700",bad:"bg-red-100 text-red-700"};
export const Tag=({t="warn",children})=><span className={"whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold "+tone[t]}>{children}</span>;
export const Btn=({v="solid",className="",...p})=>{const c={solid:"bg-brand text-white border-brand",line:"bg-white text-brand border-brand",bad:"bg-white text-red-600 border-red-600"}[v];
 return <button {...p} className={`mt-2 w-full rounded-lg border py-2.5 text-sm font-semibold disabled:opacity-40 ${c} ${className}`}/>};
export const H=({children})=><h3 className="mb-1.5 mt-3.5 text-[13px] font-semibold">{children}</h3>;
export const Field=({label,...p})=><label className="block text-[10px] text-slate-500">{label}<input {...p} className="mb-2 mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-[13px] text-slate-800"/></label>;
export const Seg=({items,value,onChange})=><div className="mb-2 flex gap-1.5">{items.map((x,i)=><button key={x} onClick={()=>onChange(i)} className={`flex-1 rounded-lg border p-2 text-xs ${value===i?"bg-slate-900 text-white":"bg-white"}`}>{x}</button>)}</div>;
export function Bars({arus}){
 if(!arus.length)return <Muted>Belum ada arus kas.</Muted>;
 const max=Math.max(1,...arus.flatMap(x=>[x.masuk,x.keluar]));
 return <details><summary>Arus harian · masuk / keluar</summary>
 {arus.map(x=><div key={x.t} className="mt-2 text-xs">{x.t} · {rp(x.masuk)} / {rp(x.keluar)}
 <div className="h-2 bg-brand" style={{width:100*x.masuk/max+"%"}}/>
 <div className="h-2 bg-accent" style={{width:100*x.keluar/max+"%"}}/></div>)}</details>
}
export const Hero=({small,big,note})=><div className="mb-2.5 rounded-xl bg-brand p-3.5 text-white"><small className="text-[11px] opacity-80">{small}</small><h2 className="my-0.5 text-[22px] font-bold">{big}</h2>{note&&<small className="text-[11px] opacity-80">{note}</small>}</div>;
