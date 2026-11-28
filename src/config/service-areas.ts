/**
 * Fallback list of Lagos delivery areas for the location selector.
 * From Phase 4 the selector reads areas from the `delivery_zones` table, so new
 * cities and areas are added as data, not code. This list is only used until
 * then and as the seed source in Phase 3.
 */
export const LAGOS_AREAS = [
  "Ajah",
  "Festac",
  "Gbagada",
  "Ikeja",
  "Ikoyi",
  "Lekki",
  "Maryland",
  "Ojo",
  "Surulere",
  "Victoria Island",
  "Yaba",
] as const;
