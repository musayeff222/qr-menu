import type { GuestSkinProps } from "../../guestSkinContract";
import { Collection, Dish } from "../../shared/Collection";
import { useSkinModel } from "../../shared/useSkinModel";

export default function Skin(props: GuestSkinProps) {
  const m = useSkinModel(props);
  const groups = m.grouped.filter(g => g.items.length);
  const searching = !!m.query.trim();
  return (
    <Collection m={m}>
      {groups.map(({ cat, items }, index) => (
        <details key={`${cat.id}-${searching}`} open={searching || index === 0}>
          <summary>
            <span>{m.catName(cat)}</span>
            <small>{items.length}</small>
          </summary>
          {items.map(product => <Dish key={String(product.id)} m={m} product={product} />)}
        </details>
      ))}
    </Collection>
  );
}
