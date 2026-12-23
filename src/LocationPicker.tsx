import { useRef, useState } from "react";
import { MapPin, LocateFixed, Minus, Plus, X } from "lucide-react";
import { mapLink, mapPoint } from "../orderContact";

type Point = {lat: number; lon: number};
function project({lat,lon}: Point, zoom: number) {
  const scale = 256 * 2 ** zoom;
  return {x: (lon + 180) / 360 * scale,
    y: (1 - Math.asinh(Math.tan(Math.max(-85, Math.min(85, lat)) * Math.PI / 180)) / Math.PI) * scale / 2};
}
function move(center: Point, zoom: number, dx: number, dy: number) {
  const {x,y} = project(center, zoom);
  const scale = 256 * 2 ** zoom;
  return {lon: Math.max(-180, Math.min(180, (x+dx)/scale*360 - 180)),
    lat: Math.max(-85, Math.min(85, Math.atan(Math.sinh(Math.PI*(1-2*(y+dy)/scale)))*180/Math.PI))};
}

export default function LocationPicker({value, t, close, choose}: {
  value:string; t:(key:string)=>string; close:()=>void; choose:(url:string)=>void;
}) {
  const previous = mapPoint(value);
  const [center, setCenter] = useState(previous || {lat:40.4093,lon:49.8671});
  const [zoom, setZoom] = useState(previous ? 16 : 12);
  const [selected, setSelected] = useState(!!previous);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);
  const drag = useRef<{x:number;y:number;center:Point} | null>(null);
  const locate = () => {
    if (!navigator.geolocation) return setError(t("gps_failed"));
    setBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(({coords})=>{
      setBusy(false);
      setCenter({lat:coords.latitude,lon:coords.longitude});
      setZoom(17);
      setSelected(true);
    },()=>{setBusy(false);setError(t("gps_failed"));},{timeout:12000,enableHighAccuracy:true});
  };
  const {x,y} = project(center,zoom);
  const tiles = [];
  for (let i=Math.floor((x-210)/256); i<=Math.floor((x+210)/256); i++) {
    for (let j=Math.floor((y-128)/256); j<=Math.floor((y+128)/256); j++) {
      if(i<0 || j<0 || i>=2**zoom || j>=2**zoom) continue;
      tiles.push(<img key={[zoom,i,j].join("/")} alt="" draggable={false}
        className="pointer-events-none absolute h-64 w-64 max-w-none"
        style={{left:"calc(50% + "+(256*i-x)+"px)",top:"calc(50% + "+(256*j-y)+"px)"}}
        src={"https://tile.openstreetmap.org/"+zoom+"/"+i+"/"+j+".png"} onError={()=>setFailed(true)} />);
    }
  }
  return <div className="fixed inset-0 z-[220] flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={close}>
    <section role="dialog" aria-modal="true" aria-label={t("map_title")} onClick={e=>e.stopPropagation()}
      className="max-h-[94dvh] w-full max-w-md space-y-3 overflow-auto rounded-2xl bg-white p-4 text-sm text-slate-900 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold">{t("map_title")}</h3>
        <button className="grid size-11 place-items-center" aria-label={t("close")} onClick={close}><X /></button>
      </div>
      <button onClick={locate} disabled={busy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border font-semibold">
        <LocateFixed size={18}/>{busy ? t("loading") : t("gps_here")}
      </button>
      <p>{t("map_hint")}</p>
      <div className="relative h-56 overflow-hidden rounded-xl bg-slate-100">
        <div role="group" tabIndex={0} aria-label={t("map_hint")} className="absolute inset-0 touch-none select-none cursor-crosshair"
          onPointerDown={e=>{
            if (busy || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current={x:e.clientX,y:e.clientY,center};
          }}
          onPointerMove={e=>{
            const d=drag.current;
            if(d && e.isPrimary) setCenter(move(d.center,zoom,d.x-e.clientX,d.y-e.clientY));
          }}
          onPointerCancel={()=>{drag.current=null}}
          onPointerUp={e=>{
            const d=drag.current;
            if(!d || !e.isPrimary) return;
            const r=e.currentTarget.getBoundingClientRect();
            if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)
              setCenter(move(d.center,zoom,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2));
            drag.current=null;
            setSelected(true);
          }}
          onKeyDown={e=>{
            if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
            e.preventDefault();
            setCenter(move(center,zoom,e.key==="ArrowLeft"?-32:e.key==="ArrowRight"?32:0,e.key==="ArrowUp"?-32:e.key==="ArrowDown"?32:0));
            setSelected(true);
          }}>{tiles}</div>
        <MapPin className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full fill-rose-600 text-white drop-shadow" size={36}/>
        <div className="absolute right-2 top-2 grid rounded-lg bg-white shadow">
          <button aria-label="+" className="grid size-11 place-items-center" onClick={()=>setZoom(Math.min(19,zoom+1))}><Plus/></button>
          <button aria-label="−" className="grid size-11 place-items-center" onClick={()=>setZoom(Math.max(3,zoom-1))}><Minus/></button>
        </div>
        <a className="absolute bottom-0 right-0 bg-white/90 px-1 text-xs" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
      </div>
      {failed && <p role="alert">{t("map_error")}</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {selected && <p className="text-center tabular-nums">{center.lat.toFixed(6)}, {center.lon.toFixed(6)}</p>}
      <button disabled={!selected || busy} onClick={()=>choose(mapLink(center.lat,center.lon))}
        className="min-h-12 w-full rounded-xl bg-emerald-700 font-bold text-white disabled:opacity-50">{t("map_confirm")}</button>
      {value && <button className="min-h-11 w-full" onClick={()=>choose("")}>{t("map_remove")}</button>}
    </section>
  </div>;
}
