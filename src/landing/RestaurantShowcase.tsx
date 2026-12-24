import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Globe, ShoppingBag, Utensils } from "lucide-react";
import { MENU_TEMPLATES } from "../menu-templates";
import { copy, locale, siteSlug } from "../../siteCopy";
import { DEMO_MENU_PREVIEW_SLUG, DEMO_QR_PUBLIC_SLUG } from "../demoMenuSlug";
import type { LandingCms } from "../lib/landingCms";
import "./showcase.css";

type Props={lang:string;value:{name:string;design:string;color:string};logo?:string;showcase?:LandingCms["showcase"];compact?:boolean};
const dishes=["Classic Burger","Brunch","Bella Special","Grill Mix","Tiramisu","Sushi Set"];
export function RestaurantShowcase({lang,value,logo,showcase,compact}:Props){
  const [selected,setSelected]=useState(0);
  const index=Math.max(0,MENU_TEMPLATES.findIndex(t=>t.id===value.design));
  const tpl=MENU_TEMPLATES[index],c=copy[locale("/"+lang)];
  const name=value.name.trim()||"Sahil Bistro";
  const hero=showcase?.slides?.[selected]?.heroImage || tpl.heroImage;
  const link="/r/"+DEMO_MENU_PREVIEW_SLUG+"?preview=true&studioPreview=1&previewTemplate="+encodeURIComponent(tpl.id);
  const image=(src:string,i:number)=><div className={"dish dish-"+i}><img key={src} src={src} alt="" onError={e=>e.currentTarget.hidden=true} /></div>;
  const rows=dishes.slice(0,3).map((_,i)=>{
    const slide=showcase?.slides?.[(selected+i+1)%showcase.slides.length];
    const n=(index+i)%MENU_TEMPLATES.length;
    return {name:slide?.name.replace(" Menyusu","")||dishes[n],img:slide?.heroImage||MENU_TEMPLATES[n].heroImage};
  });
  const menu=(mobile:boolean)=><>
    {!mobile && <div className="browser-line"><i/><i/><i/><span>menugo.az/r/{siteSlug(name)}</span></div>}
    <div className="food-banner">{image(hero,0)}<div>{logo?<img src={logo} alt=""/>:<Utensils/>}<b>{name}</b></div></div>
    <div className="menu-heading"><b>{showcase?.slides?.[selected]?.name||tpl.name}</b><ShoppingBag/></div>
    <div className="dish-list">{rows.slice(0,mobile?2:3).map((item,i)=><div key={i}>
      {image(item.img,i+1)}
      <div><b>{item.name}</b><small>{[12,9,14][i]}.00 ₼</small></div><span>+</span>
    </div>)}</div>
  </>;
  return <div className={"restaurant-example"+(compact?" single-phone":"")} style={{"--site-color":value.color} as CSSProperties}>
    <div className="device-stage">
      {!compact && <div className="desktop-device">{menu(false)}</div>}
      <div className={"phone-device skin-"+index}>{menu(true)}</div>
      {!compact && <a className="demo-code" href={`/demo/${DEMO_QR_PUBLIC_SLUG}`} target="_blank" rel="noopener noreferrer" aria-label={c[3]}>
        <img src="/previews/demo.svg" alt="" width={120} height={120} />
        <span>QR · DEMO</span>
      </a>}
    </div>
    {!compact && <div className="sample-tools">
      <div>{showcase?.slides?.slice(0,5).map((s,i)=><button key={s.id} type="button" aria-label={s.name} aria-pressed={i===selected} onClick={()=>setSelected(i)}><span/></button>)}</div>
      <a href={link} target="_blank" rel="noopener noreferrer"><Globe size={14}/>{c[14]}<ArrowUpRight size={15}/></a>
    </div>}
  </div>
}
