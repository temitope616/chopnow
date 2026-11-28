import type { OpeningHours } from "@/db/schema";

export const WEEKDAYS = [
  ["mon", "Monday"],
  ["tue", "Tuesday"],
  ["wed", "Wednesday"],
  ["thu", "Thursday"],
  ["fri", "Friday"],
  ["sat", "Saturday"],
  ["sun", "Sunday"],
] as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Reads hours_<day>_open / _close / _closed fields from the restaurant form. */
export function parseOpeningHours(raw: Record<string, unknown>): OpeningHours {
  const hours: OpeningHours = {};
  for (const [day] of WEEKDAYS) {
    if (raw[`hours_${day}_closed`] === "on") continue;
    const open = String(raw[`hours_${day}_open`] ?? "");
    const close = String(raw[`hours_${day}_close`] ?? "");
    if (TIME.test(open) && TIME.test(close)) hours[day] = { open, close };
  }
  return hours;
}
