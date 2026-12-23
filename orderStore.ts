import type { Knex } from "knex";
import { createHash } from "node:crypto";
import { tokenExpired } from "./requestSecurity.js";

type OrderData = { restaurant_id: number; device_id: string; total_amount: number; [k: string]: unknown };
type Payload = { access_nonce: string; access_exp: number; [k: string]: unknown };

// Keep retry metadata inside the existing payload so older installations need no schema change.
export async function recordOrder(db: Knex, row: OrderData, payload: Payload, retryKey: string, request: unknown) {
  const restaurantId = row.restaurant_id;
  const digest = (value: string) => createHash("sha256").update(value).digest("hex");
  const key = retryKey && digest(retryKey);
  const fingerprint = key && digest(JSON.stringify(request));
  return db.transaction(async trx => {
    if (key) {
      // Serialize concurrent submissions per restaurant. SQLite uses one connection.
      await trx("restaurants").select("id").where({ id: restaurantId }).forUpdate().first();
      const previous = await trx("menu_orders")
        .where({ restaurant_id: restaurantId, device_id: row.device_id })
        .where("payload", "like", '%"retry_key":"' + key + '"%')
        .first();
      if (previous) {
        const old = JSON.parse(previous.payload);
        if (old.retry_key !== key || old.fingerprint !== fingerprint || old.access_revoked || tokenExpired(old.access_exp)) {
          return null;
        }
        return { id: Number(previous.id), status: previous.status, total: Number(previous.total_amount),
          nonce: String(old.access_nonce), exp: Number(old.access_exp) };
      }
    }
    const [id] = await trx("menu_orders").insert({
      ...row, status: "pending",
      payload: JSON.stringify({ ...(key ? { retry_key: key, fingerprint } : {}), ...payload }),
    });
    await trx("order_status_logs").insert({
      order_id: id, restaurant_id: restaurantId, from_status: null, to_status: "pending", actor: "system",
    });
    return { id: Number(id), status: "pending", total: row.total_amount,
      nonce: payload.access_nonce, exp: payload.access_exp };
  });
}
