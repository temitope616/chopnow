import type { OpeningHours } from "@/db/schema";

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
type Day = (typeof DAYS)[number];

/** Current weekday and minutes since midnight in Lagos (WAT, UTC+1, no daylight saving). */
export function lagosClock(now: Date): { day: Day; minutes: number } {
  const lagos = new Date(now.getTime() + 60 * 60 * 1000);
  return { day: DAYS[lagos.getUTCDay()], minutes: lagos.getUTCHours() * 60 + lagos.getUTCMinutes() };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export type OpenState = { open: boolean; label: string };

/**
 * Whether a restaurant is taking orders right now: the manual "accepting
 * orders" switch must be on and the time must be inside today's hours.
 * Handles hours that run past midnight (e.g. 18:00–02:00).
 */
export function openState(hours: OpeningHours, acceptingOrders: boolean, now: Date): OpenState {
  if (!acceptingOrders) return { open: false, label: "Not taking orders" };
  const { day, minutes } = lagosClock(now);
  const prevDay = DAYS[(DAYS.indexOf(day) + 6) % 7];

  const today = hours[day];
  if (today) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    const overnight = close <= open;
    if (minutes >= open && (overnight || minutes < close)) return { open: true, label: `Open until ${today.close}` };
    if (minutes < open) return { open: false, label: `Opens at ${today.open}` };
  }
  // Still inside yesterday's overnight hours?
  const yesterday = hours[prevDay];
  if (yesterday) {
    const open = toMinutes(yesterday.open);
    const close = toMinutes(yesterday.close);
    if (close <= open && minutes < close) return { open: true, label: `Open until ${yesterday.close}` };
  }
  return { open: false, label: "Closed today" };
}

export const WEEKDAY_LABELS: Record<Day, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};
export const WEEK_ORDER: Day[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
