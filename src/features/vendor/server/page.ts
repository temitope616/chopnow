import "server-only";
import { notFound } from "next/navigation";
import { getVendorContext, type VendorContext } from "./access";

/**
 * Called at the top of every vendor page. Pages render in parallel with the
 * layout, so each page checks membership itself before loading any data.
 */
export async function vendorPage(): Promise<VendorContext> {
  const ctx = await getVendorContext();
  if (!ctx) notFound();
  return ctx;
}
