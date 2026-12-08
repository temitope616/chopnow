import Image from "next/image";

const DISHES: [string, string][] = [
  ["Jollof rice", "jollof"],
  ["Suya", "suya"],
  ["Amala & ewedu", "amala"],
  ["Shawarma", "shawarma"],
  ["Pounded yam & egusi", "egusi"],
  ["Ofada & ayamase", "ofada"],
  ["Small chops", "small-chops"],
  ["Puff-puff", "puff-puff"],
  ["Chapman", "chapman"],
  ["Pizza", "pizza"],
  ["Akara", "akara"],
  ["Smoothies", "smoothie"],
];

/** Endless, slow strip of dishes under the hero. CSS-only; pauses on hover and for reduced motion. */
export function DishMarquee() {
  const row = DISHES.map(([label, key]) => (
    <li
      key={key}
      className="flex shrink-0 items-center gap-2.5 rounded-full border bg-card/90 py-1.5 pr-4 pl-1.5 shadow-sm"
    >
      <span className="relative size-8 overflow-hidden rounded-full">
        <Image src={`/food/${key}.webp`} alt="" fill sizes="32px" className="object-cover" />
      </span>
      <span className="text-sm font-medium whitespace-nowrap">{label}</span>
    </li>
  ));
  return (
    <div
      className="group relative overflow-hidden border-t bg-background/60 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] py-4"
      aria-hidden="true"
    >
      <ul className="flex w-max animate-[marquee_40s_linear_infinite] gap-3 group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row}
        {row}
      </ul>
    </div>
  );
}
