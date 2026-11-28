import { describe, expect, it } from "vitest";
import { lagosClock, openState } from "./hours";

// 2026-11-30 is a Monday. Times are UTC; Lagos is UTC+1.
const at = (utc: string) => new Date(`2026-11-30T${utc}:00Z`);
const weekdays = { mon: { open: "09:00", close: "22:00" }, tue: { open: "09:00", close: "22:00" } };

describe("lagosClock", () => {
  it("converts UTC to Lagos time", () => {
    expect(lagosClock(at("08:30"))).toEqual({ day: "mon", minutes: 9 * 60 + 30 });
  });
  it("rolls over to the next day after 23:00 UTC", () => {
    expect(lagosClock(at("23:30")).day).toBe("tue");
  });
});

describe("openState", () => {
  it("is open inside today's hours", () => {
    expect(openState(weekdays, true, at("12:00"))).toEqual({ open: true, label: "Open until 22:00" });
  });
  it("says when it opens later today", () => {
    expect(openState(weekdays, true, at("06:00"))).toEqual({ open: false, label: "Opens at 09:00" });
  });
  it("is closed after closing time", () => {
    expect(openState(weekdays, true, at("21:30")).open).toBe(false); // 22:30 Lagos
  });
  it("respects the manual switch", () => {
    expect(openState(weekdays, false, at("12:00"))).toEqual({ open: false, label: "Not taking orders" });
  });
  it("is closed on days without hours", () => {
    expect(openState({ tue: weekdays.tue }, true, at("12:00"))).toEqual({ open: false, label: "Closed today" });
  });
  it("handles hours past midnight", () => {
    const late = { mon: { open: "18:00", close: "02:00" } };
    expect(openState(late, true, at("22:00")).open).toBe(true); // Mon 23:00 Lagos
    expect(openState(late, true, at("23:30")).open).toBe(true); // Tue 00:30 Lagos, still Monday's shift
  });
});
