import { validPhone, mapPoint, mapLink, whatsappDigits } from "../orderContact.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import knex from "knex";
import { isWithinOpeningHours, restaurantAcceptsOrders } from "../businessHours.js";
import { effectivePlan } from "../subscriptions.js";
import { recordOrder } from "../orderStore.js";

test("daily hours use Baku time, including legacy text and exact closing time", () => {
  const daily = "Hər gün 09:00 - 23:00";
  assert.equal(isWithinOpeningHours(daily, new Date("2026-12-21T05:00Z")), true);
  assert.equal(isWithinOpeningHours(daily, new Date("2026-12-21T19:00Z")), false);
  assert.equal(isWithinOpeningHours("Every day 09:00 - 23:00", new Date("2026-12-21T21:30Z")), false);
  assert.equal(isWithinOpeningHours("24/7"), true);
  assert.equal(restaurantAcceptsOrders("invalid", true), false);
  assert.equal(restaurantAcceptsOrders("", false), true);
});

test("overnight shift belongs to its opening day and ends next day", () => {
  const raw = JSON.stringify({ slots: { mon: [{ open: "18:00", close: "02:00" }] } });
  const at = (s: string) => isWithinOpeningHours(raw, new Date(s + "+04:00"));
  assert.equal(at("2026-12-21T01:00"), false);
  assert.equal(at("2026-12-21T22:00"), true);
  assert.equal(at("2026-12-22T01:59"), true);
  assert.equal(at("2026-12-22T02:00"), false);
});

function memoryDb() {
  return knex({ client: "better-sqlite3", connection: { filename: ":memory:" }, useNullAsDefault: true });
}
test("expired plan loses overrides, renewal restores the assigned tier", async t => {
  const db = memoryDb();
  t.after(() => db.destroy());
  await db.schema.createTable("subscription_plans", table => {
    table.increments("id");
    table.string("slug");
    table.boolean("is_active").defaultTo(true);
  });
  await db("subscription_plans").insert([{ slug: "free" }, { slug: "vip" }]);
  const expired = await effectivePlan(db, { subscription_plan_id: 2, subscription_ends_at: "2020-01-01" });
  assert.equal(expired.plan.slug, "free");
  assert.equal(expired.allowOverrides, false);
  const renewed = await effectivePlan(db, { subscription_plan_id: 2, subscription_ends_at: new Date(Date.now() + 60000) });
  assert.equal(renewed.plan.slug, "vip");
  assert.equal(renewed.allowOverrides, true);
});

test("concurrent retries create one order, and a failed log rolls back the order", async t => {
  const db = memoryDb();
  t.after(() => db.destroy());
  await db.raw("create table restaurants(id integer primary key)");
  await db.raw("insert into restaurants values (1)");
  await db.raw("create table menu_orders(id integer primary key, restaurant_id integer, device_id text, total_amount real, status text, payload text)");
  await db.raw("create table order_status_logs(order_id integer, restaurant_id integer, from_status text, to_status text, actor text)");
  const submit = (key: string, qty = 1) => recordOrder(db,
    { restaurant_id: 1, device_id: "device", total_amount: 5 },
    { access_nonce: "test", access_exp: Math.ceil(Date.now() / 1000) + 60 }, key, { qty });
  const [first, retry] = await Promise.all([submit("same"), submit("same")]);
  assert.deepEqual(first, retry);
  assert.equal(await submit("same", 2), null);
  assert.equal((await db("order_status_logs")).length, 1);
  await db.schema.dropTable("order_status_logs");
  await assert.rejects(submit("another"), /order_status_logs/);
  assert.equal((await db("menu_orders")).length, 1);
});

test("checkout rejects short input and accepts local and international phone formats", () => {
  for (const input of ["123", "+994123", "123abc45678", "0000000000", "+994000000000"]) assert.equal(validPhone(input), false);
  for (const input of ["050 123 45 67", "994501234567", "+994 (50) 123-45-67", "+90 555 123 45 67"]) assert.equal(validPhone(input), true);
});

test("only coordinate links are displayed in delivery orders", () => {
  assert.deepEqual(mapPoint(mapLink(40.123, 49.456)), { lat: 40.123, lon: 49.456 });
  assert.equal(mapPoint(mapLink(95, 55)), null);
  assert.equal(mapPoint("https://example.org"), null);
});

test("local numbers use the international WhatsApp format", () => {
  assert.equal(whatsappDigits("050 123 45 67"), "994501234567");
  assert.equal(whatsappDigits("+994 50 123 45 67"), "994501234567");
  assert.equal(whatsappDigits("+90 555 123 45 67"), "905551234567");
});
