import type { GuestSkinProps } from "../../guestSkinContract";
import { Collection, Dish } from "../../shared/Collection";
import { useSkinModel } from "../../shared/useSkinModel";

export default function Skin(props: GuestSkinProps) {
  const m = useSkinModel(props);
  const groups = m.grouped.filter(g => g.items.length);
  return (
    <Collection m={m}>
      <nav aria-label={m.tx("categories", "Kateqoriyalar")}>
        {groups.map(({ cat }) => (
          <button key={String(cat.id)} type="button" onClick={() => {
            m.setActiveCategory(Number(cat.id));
            document.getElementById(`ember-category-${cat.id}`)?.scrollIntoView({ block: "start" });
          }}>{m.catName(cat)}</button>
        ))}
      </nav>
      {groups.map(({ cat, items }) => (
        <section id={`ember-category-${cat.id}`} key={String(cat.id)}>
          <h2>{m.catName(cat)}</h2>
          <div className="gallery" tabIndex={0} role="region" aria-label={m.catName(cat)}>
            {items.map(product => <Dish key={String(product.id)} m={m} product={product} />)}
          </div>
        </section>
      ))}
    </Collection>
  );
}
