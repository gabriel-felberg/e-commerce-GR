import type { StoreOpeningDay } from "./admin-data";

const storeTimeZone = "America/Sao_Paulo";

export function getStoreLocalTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: storeTimeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const weekdays: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    weekday: weekdays[values.weekday] ?? 0,
    time: `${values.hour}:${values.minute}`,
  };
}

export function isStoreOpenNow(hours: StoreOpeningDay[], date = new Date()) {
  const local = getStoreLocalTime(date);
  const day = hours.find((entry) => entry.weekday === local.weekday);
  return Boolean(day?.open && local.time >= day.opensAt && local.time < day.closesAt);
}

