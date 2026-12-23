import { bakuTime, type Schedule } from "../../businessHours";
export { isWithinOpeningHours, restaurantAcceptsOrders, type DayKey } from "../../businessHours";
export type OpeningHoursJson = { slots?: Schedule };
export function todayDayKey(now = new Date()) { return bakuTime(now).day; }
