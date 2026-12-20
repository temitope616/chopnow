import "server-only";
import { ActionError } from "@/features/admin/server/action";
import type { VendorContext } from "./access";

/** Meals can be added or changed once the owner's identity is verified. Demo restaurants are exempt. */
export function canPostFood(r: Pick<VendorContext["restaurant"], "isDemo" | "kycStatus">): boolean {
  return r.isDemo || r.kycStatus === "verified";
}

export function assertCanPostFood(ctx: VendorContext): void {
  if (!canPostFood(ctx.restaurant))
    throw new ActionError(
      ctx.restaurant.kycStatus === "pending"
        ? "Your verification is being reviewed. You can add meals once ChopNow approves it."
        : "Verify your identity first (Verification page), then you can add meals.",
    );
}

export const ID_TYPES = ["NIN", "Driver's licence", "International passport", "Voter's card"] as const;

const MAX_PHOTO_BYTES = 1_500_000;

/** Checks an uploaded photo is a real JPEG, PNG or WebP (by its first bytes) and not too big. */
export async function readPhoto(file: File | null, label: string): Promise<{ data: Buffer; type: string }> {
  if (!file || file.size === 0) throw new ActionError(`Add ${label}.`);
  if (file.size > MAX_PHOTO_BYTES)
    throw new ActionError(`${label[0].toUpperCase()}${label.slice(1)} is too large (max 1.5 MB).`);
  const data = Buffer.from(await file.arrayBuffer());
  const type =
    data[0] === 0xff && data[1] === 0xd8
      ? "image/jpeg"
      : data[0] === 0x89 && data[1] === 0x50
        ? "image/png"
        : data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP"
          ? "image/webp"
          : null;
  if (!type) throw new ActionError(`${label[0].toUpperCase()}${label.slice(1)} must be a JPEG, PNG or WebP photo.`);
  return { data, type };
}
