"use server";

import { z } from "zod";
import { getDeliveryAreas } from "@/features/catalog/delivery";
import { getCategories, searchSuggestions } from "@/features/catalog/queries";

const query = z.string().trim().min(2).max(60);

/** Suggestions while typing in a search box. Public data only. */
export async function suggest(q: string) {
  const parsed = query.safeParse(q);
  if (!parsed.success) return { meals: [], restaurants: [] };
  return searchSuggestions(parsed.data);
}

/** Popular categories to offer before anything is typed. */
export async function popularSearches() {
  const cats = await getCategories();
  return cats.slice(0, 6).map((c) => c.name);
}

/** Delivery areas for the location picker, read from the delivery zones in the database. */
export async function deliveryAreaNames() {
  const areas = await getDeliveryAreas();
  return [...new Set(areas.map((a) => a.area))];
}
