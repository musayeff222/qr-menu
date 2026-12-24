import type { ReactNode } from "react";
import { MapPin, Phone, ShoppingBag } from "lucide-react";
import type { SkinModel } from "./useSkinModel";
import { AddBtn, CartOverlay, DetailSheet, EmptyMenu, FallbackImg, LangSelect, PriceTag, ProductSearch, SkinChrome } from "./primitives";
import "./collection.css";

type ModelProps = { m: SkinModel };

export function Collection({ m, children }: ModelProps & { children: ReactNode }) {
  return (
    <SkinChrome m={m}>
      <div className={`collection ${m.meta.id}`}>
        <header>
          <FallbackImg src={m.cover} alt="" className="cover" priority />
          <div className="identity">
            {m.logo && <img src={m.logo} alt="" />}
            <h1>{m.name}</h1>
            {m.tagline && <p>{m.tagline}</p>}
          </div>
        </header>
        <div className="tools">
          <LangSelect value={m.currentLang} onChange={m.setCurrentLang} />
          {m.phone && <a href={`tel:${m.phone.replace(/\s/g, "")}`} aria-label={m.phone}><Phone size={18} /></a>}
          {m.mapsUrl && <a href={m.mapsUrl} aria-label={m.tx("info", "Məlumat")}><MapPin size={18} /></a>}
          <button type="button" onClick={m.openCart} className="bag">
            <ShoppingBag size={18} /><span className="sr-only">{m.tx("nav_cart", "Səbət")}</span>
            {m.cartCount}{m.cartCount > 0 && <> · {m.formatPrice(m.cartTotal)}</>}
          </button>
        </div>
        <ProductSearch m={m} className="mb-4" />
        {m.grouped.some(g => g.items.length) ? children : <EmptyMenu t={m.t} />}
      </div>
      <CartOverlay m={m} />
      <DetailSheet m={m}>
        {m.detail && <FallbackImg src={m.productImg(m.detail)} alt="" className="aspect-[16/10] w-full object-cover" />}
      </DetailSheet>
    </SkinChrome>
  );
}

export function Dish({ m, product }: ModelProps & { product: Record<string, unknown> }) {
  const description = m.productDesc(product);
  return (
    <article>
      <button type="button" className="dish-view" onClick={() => m.setDetail(product)}>
        <FallbackImg src={m.productImg(product)} alt="" className="dish-photo" />
        <span className="caption">
          <strong>{m.productName(product)}</strong>
          {description && <span className="description line-clamp-2">{description}</span>}
          <PriceTag product={product} className="block mt-1 text-sm" />
        </span>
      </button>
      <AddBtn m={m} product={product} compact className="add-dish" />
    </article>
  );
}
