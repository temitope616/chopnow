import { describe, expect, it } from "vitest";
import { canTransition, nextStatus } from "./transitions";

describe("order transitions", () => {
  it("moves one step forward at a time", () => {
    expect(nextStatus("placed")).toBe("confirmed");
    expect(nextStatus("delivered")).toBeNull();
    expect(nextStatus("cancelled")).toBeNull();
  });

  it("lets restaurants confirm, prepare and mark ready", () => {
    expect(canTransition("placed", "confirmed", "restaurant")).toBe(true);
    expect(canTransition("confirmed", "preparing", "restaurant")).toBe(true);
    expect(canTransition("preparing", "ready_for_pickup", "restaurant")).toBe(true);
  });

  it("blocks skipping steps, even for admins", () => {
    expect(canTransition("placed", "delivered", "admin")).toBe(false);
    expect(canTransition("placed", "preparing", "restaurant")).toBe(false);
  });

  it("blocks roles from moves that aren't theirs", () => {
    expect(canTransition("placed", "confirmed", "customer")).toBe(false);
    expect(canTransition("rider_assigned", "out_for_delivery", "restaurant")).toBe(false);
    expect(canTransition("pending_payment", "placed", "restaurant")).toBe(false);
  });

  it("applies cancellation rules per role", () => {
    expect(canTransition("placed", "cancelled", "customer")).toBe(true);
    expect(canTransition("confirmed", "cancelled", "customer")).toBe(false);
    expect(canTransition("confirmed", "cancelled", "restaurant")).toBe(true);
    expect(canTransition("preparing", "cancelled", "restaurant")).toBe(false);
    expect(canTransition("rider_assigned", "cancelled", "admin")).toBe(true);
    expect(canTransition("out_for_delivery", "cancelled", "admin")).toBe(false);
    expect(canTransition("delivered", "cancelled", "admin")).toBe(false);
  });
});
