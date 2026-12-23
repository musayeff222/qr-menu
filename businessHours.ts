export const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type DayKey = typeof days[number];
export type Slot = { open: string; close: string };
export type Schedule = Partial<Record<DayKey, Slot[]>>;

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Baku", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export function bakuTime(now = new Date()) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(p => [p.type, p.value]));
  return { day: parts.weekday.toLowerCase() as DayKey, minute: +parts.hour * 60 + +parts.minute };
}

const time = /^(?:[01]?\d|2[0-3]):[0-5]\d$/;
function minutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function parseSchedule(raw: string, editing = false): Schedule | null {
  const text = raw.trim();
  if (/^24\s*\/\s*7$/.test(text)) return daily({ open: "00:00", close: "24:00" });
  const range = text.match(/^(?:(?:hər gün|her gün|every day|daily|ежедневно)\s*:?\s*)?(\d{1,2}:\d\d)\s*[-–—]\s*(\d{1,2}:\d\d)$/i);
  if (range) return validSlot({ open: range[1], close: range[2] }) ? daily({ open: range[1], close: range[2] }) : null;
  try {
    const slots = JSON.parse(text)?.slots;
    if (!slots || Array.isArray(slots) || typeof slots !== "object") return null;
    for (const [day, list] of Object.entries(slots)) {
      if (!days.includes(day as DayKey) || !Array.isArray(list) || !list.every(slot => validSlot(slot, editing))) return null;
    }
    return slots;
  } catch {
    return null;
  }
}
function validSlot(slot: Slot, editing = false) {
  return !!slot && typeof slot.open === "string" && typeof slot.close === "string" &&
    time.test(slot.open) && (time.test(slot.close) || slot.close === "24:00") && (editing || minutes(slot.open) !== minutes(slot.close));
}
function daily(slot: Slot): Schedule {
  return Object.fromEntries(days.map(day => [day, [slot]]));
}
export function isWithinOpeningHours(raw: string | null | undefined, now = new Date()) {
  const slots = parseSchedule(raw || "");
  if (!slots) return false;
  const { day, minute } = bakuTime(now);
  const yesterday = days[(days.indexOf(day) + 6) % 7];
  return (slots[day] || []).some(({ open, close }) =>
    minute >= minutes(open) && (minutes(close) < minutes(open) || minute < minutes(close))
  ) || (slots[yesterday] || []).some(({ open, close }) =>
    minutes(close) < minutes(open) && minute < minutes(close)
  );
}
export function restaurantAcceptsOrders(raw: string | null | undefined, strict: boolean | number | undefined, now = new Date()) {
  return !strict || isWithinOpeningHours(raw, now);
}
