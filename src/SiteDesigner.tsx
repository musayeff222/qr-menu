import {MENU_TEMPLATE_IDS_ORDERED} from "../planTemplatePolicy";
import { MENU_TEMPLATES } from "./menu-templates";
import { copy, locale, siteSlug } from "../siteCopy";
import { DEMO_MENU_PREVIEW_SLUG } from "./demoMenuSlug";
export const blankSite={name:"",design:MENU_TEMPLATES[0].id as string,color:"#0d9174"};
export function draftSite(){
  try{return {...blankSite,...JSON.parse(sessionStorage.getItem("siteDraft") || "{}")}}catch{return blankSite}
}
export function SiteDesigner({lang,value,onChange,max=MENU_TEMPLATES.length}:{lang:string,value:typeof blankSite,onChange:(v:typeof blankSite)=>void,max?:number}){
  const c=copy[locale("/"+lang)];
  const tpl=MENU_TEMPLATES.find(t=>t.id===value.design)||MENU_TEMPLATES[0];
  return <div className="min-w-0 space-y-4 text-left text-sm">
    <label className="block font-semibold">{c[5]}
      <input className="mt-2 block min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900" maxLength={120} value={value.name} placeholder="Sahil Bistro" onChange={e=>onChange({...value,name:e.target.value})}/>
    </label>
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1 font-semibold">{c[8]}
        <select className="mt-2 block h-12 w-full rounded-xl border border-slate-300 bg-white px-2 text-base text-slate-900" value={value.design} onChange={e=>onChange({...value,design:e.target.value})}>
          {MENU_TEMPLATES.filter(t=>MENU_TEMPLATE_IDS_ORDERED.slice(0,max < 0 ? undefined : max).includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <label className="font-semibold">{c[9]}<input type="color" className="mt-2 block h-12 w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1" value={value.color} onChange={e=>onChange({...value,color:e.target.value})}/></label>
    </div>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900">
      <div className="break-all px-4 py-2 text-xs text-slate-600">{c[14]} · menugo.az/r/{siteSlug(value.name.trim()||"Sahil Bistro")}</div>
      <div className="relative flex min-h-28 items-end bg-slate-900 p-4 text-white" style={{borderBottom:"6px solid "+value.color}}>
        <img className="absolute inset-0 h-full w-full object-cover opacity-40" key={tpl.id} src={tpl.heroImage} onError={e=>e.currentTarget.hidden=true} alt="" loading="lazy"/>
        <strong className="relative break-all text-xl">{value.name.trim()||"Sahil Bistro"}</strong>
      </div>
      <a className="flex min-h-12 items-center justify-between gap-2 px-4 font-semibold" target="_blank" rel="noopener noreferrer" href={"/r/"+DEMO_MENU_PREVIEW_SLUG+"?preview=true&studioPreview=1&previewTemplate="+encodeURIComponent(tpl.id)}>{tpl.name} <span>{c[3]} ↗</span></a>
    </div>
  </div>
}
