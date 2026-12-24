import type { GuestSkinProps } from "../../guestSkinContract";
import { Collection, Dish } from "../../shared/Collection";
import { useSkinModel } from "../../shared/useSkinModel";

export default function Skin(props: GuestSkinProps) {
  const m = useSkinModel(props);
  const groups = m.grouped.filter(g => g.items.length);
  const active = groups.find(g => Number(g.cat.id) === m.activeCategory) ?? groups[0];
  const searching = !!m.query.trim();
  return (
    <Collection m={m}>
      <div className="catalog">
        {!searching && (
          <nav aria-label={m.tx("categories", "Kateqoriyalar")}>
            {groups.map(({ cat }) => (
              <button key={String(cat.id)} type="button" aria-pressed={cat === active?.cat}
                onClick={() => m.setActiveCategory(Number(cat.id))}>
                {m.catName(cat)}
              </button>
            ))}
          </nav>
        )}
        <div className="min-w-0 flex-1">
          {groups.filter(g => searching || g === active).map(({ cat, items }) => (
            <section key={String(cat.id)}>
              <h2>{m.catName(cat)}</h2>
              <div className="tiles">
                {items.map(product => <Dish key={String(product.id)} m={m} product={product} />)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Collection>
  );
}
