/**
 * Illustrative food photography (licensed, from Wikimedia Commons; see
 * /credits). Used ONLY where a restaurant hasn't uploaded its own photo, matched
 * by dish name. Restaurant-uploaded photos always take priority.
 */
const RULES: [RegExp, string][] = [
  [/jollof/i, "jollof"],
  [/fried rice/i, "fried-rice"],
  [/ofada/i, "ofada"],
  [/coconut rice|native rice/i, "coconut-rice"],
  [/white rice|rice and stew/i, "ofada"],
  [/amala|ewedu/i, "amala"],
  [/egusi|pounded yam|eba|fufu|semo|ogbono|okra/i, "egusi"],
  [/suya/i, "suya"],
  [/grilled fish|fish/i, "grilled-fish"],
  [/grilled chicken|peppered turkey|turkey/i, "grilled-chicken"],
  [/chicken and chips|chips/i, "chicken-chips"],
  [/shawarma/i, "shawarma"],
  [/burger/i, "burger"],
  [/pizza/i, "pizza"],
  [/french fries|fries/i, "chicken-chips"],
  [/spaghetti|pasta/i, "spaghetti"],
  [/akara/i, "akara"],
  [/meat pie/i, "meat-pie"],
  [/puff/i, "puff-puff"],
  [/small chops/i, "small-chops"],
  [/plantain|dodo/i, "plantain"],
  [/chapman|zobo/i, "chapman"],
  [/juice|water|soft drink/i, "juice"],
  [/smoothie|milkshake/i, "smoothie"],
  [/coffee/i, "coffee"],
  [/doughnut/i, "doughnut"],
  [/cake|ice cream|dessert/i, "dessert"],
  [/bread and omelette|yam and egg|egg/i, "akara"],
];

/** Photo path for a dish name, or null when no good match exists (the icon tile is used instead). */
export function illustrativePhoto(name: string | null | undefined): string | null {
  if (!name) return null;
  for (const [re, key] of RULES) if (re.test(name)) return `/food/${key}.webp`;
  return null;
}

/** A cover for a restaurant without one: its signature dish, from cuisine tags or name. */
export function illustrativeCover(name: string, cuisineTags: string[] = []): string | null {
  const text = `${name} ${cuisineTags.join(" ")}`;
  const byCuisine: [RegExp, string][] = [
    [/suya|grill/i, "suya"],
    [/swallow|soup|yoruba|ewedu/i, "egusi"],
    [/fast food|burger|shawarma/i, "shawarma"],
    [/breakfast|akara/i, "akara"],
    [/drink|zobo|chapman/i, "chapman"],
    [/rice|nigerian|kitchen/i, "jollof"],
  ];
  for (const [re, key] of byCuisine) if (re.test(text)) return `/food/${key}.webp`;
  return "/food/small-chops.webp";
}
