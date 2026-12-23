import { home,locale,languages,copy,guides } from "./siteCopy.js";
const base="https://menugo.az";
const esc=(value:string)=>String(value).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export const paths=[...languages.map(home),...Object.keys(guides).map(k=>"/"+k)];
export const sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>"<url><loc>"+base+p+"</loc></url>").join("")+"</urlset>";
// Only infrastructure operators may add domains after validating DNS ownership and TLS.
export function domainMap(raw:string){
  const hosts=new Map<string,number>();
  for(const [host,id] of Object.entries(JSON.parse(raw||"{}"))){
    if(!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)||/(^|\.)menugo\.az$/.test(host)||!Number.isSafeInteger(id)||Number(id)<=0) throw Error("Invalid restaurant domain mapping");
    hosts.set(host,Number(id));
  }
  return hosts;
}
type Site={name:string;slug:string;id:number};
export function renderPage(html:string,path:string,site?:Site,preview=false,cms:Record<string,string>={}){
  const lang=locale(path),c=copy[lang],landing=!site && languages.some(l=>home(l)===path);
  const guide=Object.hasOwn(guides,path.slice(1))?guides[path.slice(1)]:undefined;
  const title=site?site.name+" | Menyu":guide?guide[0]+" | MenuGo":landing?(cms.meta_title||c[0]+" | MenuGo"):"MenuGo";
  const desc=site?site.name+" — menyu və qiymətlər":guide?guide[1]:landing?(cms.meta_description||c[1]):"MenuGo";
  const url=base+(site?"/r/"+encodeURIComponent(site.slug):path);
  const indexable=!preview && Boolean(site||guide||landing);
  const alt=landing?[...languages,"x-default"].map(l=>'<link rel="alternate" hreflang="'+l+'" href="'+base+home(l==="x-default"?"az":l)+'">').join(""):"";
  const json=JSON.stringify({"@context":"https://schema.org","@type":site?"Restaurant":landing?"WebSite":"WebPage",name:site?.name||title,url,description:desc}).replaceAll("<","\\u003c");
  const head='<title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><meta name="robots" content="'+(indexable?"index, follow":"noindex, nofollow")+'">'+
    (indexable?'<link rel="canonical" href="'+esc(url)+'">'+alt+'<script type="application/ld+json">'+json+'</script>':"")+
    '<meta property="og:url" content="'+esc(url)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(desc)+'">';
  const links=Object.entries(guides).map(([key,[label]])=>'<a href="/'+key+'">'+esc(label)+'</a>').join(" · ");
  const content=guide?'<a href="/">MenuGo</a><h1>'+esc(guide[0])+'</h1><p>'+esc(guide[1])+'</p><p>'+esc(guide[2])+'</p>'+
    (path==="/elaqe"?'<a href="mailto:info@menugo.az">info@menugo.az</a> ':'')+
    '<p><a href="/#pricing">Paketlərə bax</a> · <a href="/#templates">Dizaynları sına</a> · <a href="/register">Pulsuz sayt yarat</a></p><nav>'+links+'</nav>'
    :landing?'<h1>'+esc(cms.hero_title||c[0])+'</h1><p>'+esc(cms.hero_sub||c[1])+'</p><a href="/register?lang='+lang+'">'+c[2]+'</a><p>'+c[7]+'</p><nav>'+links+'</nav>'
    :site?'<h1>'+esc(site.name)+'</h1>':"";
  if(guide) html=html.replace(/<script\b[^>]*type="module"[^>]*><\/script>/g,"");
  return html.replace('<html lang="az">','<html lang="'+lang+'">')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>|<noscript>[\s\S]*?<\/noscript>|<meta\s+(?:name|property)="(?:description|keywords|robots|og:locale|og:url|og:title|og:description|twitter:title|twitter:description)"[^>]*>|<link rel="canonical"[^>]*>/g,"")
    .replace(/<title>.*?<\/title>/,()=>head)
    .replace('<div id="root"></div>',()=>'<div id="root"'+(site && path==="/"?' data-site="'+esc(site.slug)+'"':'')+'>'+(content?'<main style="max-width:760px;margin:5vh auto;padding:24px;font:17px/1.8 system-ui;color:#123634;background:white"><style>main.mg-guide a{color:#006d55;text-decoration:underline}main.mg-guide p{margin:20px 0}main.mg-guide h1{font:bold clamp(28px,5vw,44px)/1.2 system-ui;margin:28px 0}</style>'+content+'</main>':"")+'</div>').replace('<main style="max-width:760px','<main class="mg-guide" style="max-width:760px');
}
