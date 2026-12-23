import type { Knex } from "knex";

export function expiredAt(end: string | Date | null | undefined, now = Date.now()) {
  if (!end) return false;
  const ms = new Date(end).getTime();
  return !Number.isFinite(ms) || ms <= now;
}

export async function effectivePlan(db: Knex, restaurant: Record<string, any>) {
  const expired = expiredAt(restaurant.subscription_ends_at);
  const assigned = restaurant.subscription_plan_id && !expired
    ? await db("subscription_plans").where({ id: restaurant.subscription_plan_id, is_active: true }).first()
    : null;
  const plan = assigned || await db("subscription_plans").where({ slug: "free", is_active: true }).first();
  // An unavailable free tier must never result in unlimited usage.
  if (!plan) throw new Error("No active fallback plan configured");
  return { plan, allowOverrides: !expired && (!!assigned || !restaurant.subscription_plan_id) };
}
