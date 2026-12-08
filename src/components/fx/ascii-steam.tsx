"use client";

import { useEffect, useRef } from "react";

/**
 * ASCII animation: a bowl of jollof with rising, drifting steam, drawn in text
 * at ~10 fps. Decorative (aria-hidden); pauses off-screen and for reduced motion.
 */
const BOWL = [
  "    .-~~~~~~~~~~~~~~-.    ",
  "  /  o  .  o   .  o   \\  ",
  " |  .  o  JOLLOF  o  .  | ",
  "  \\____________________/  ",
  "     \\______________/     ",
];
const WIDTH = 26;
const STEAM_ROWS = 7;
const CHARS = [" ", ".", "'", "~", "(", ")", "s"];

export function AsciiSteam({ className }: { className?: string }) {
  const ref = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t = 0;
    let raf = 0;
    let last = 0;
    let visible = true;

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible || time - last < 100) return;
      last = time;
      t += 1;
      const rows: string[] = [];
      for (let y = 0; y < STEAM_ROWS; y++) {
        let row = "";
        for (let x = 0; x < WIDTH; x++) {
          // three wisps that sway with height and time
          const rise = STEAM_ROWS - y;
          let v = 0;
          for (const [cx, phase] of [
            [8, 0],
            [13, 2.1],
            [18, 4.2],
          ] as const) {
            const sway = Math.sin(t * 0.25 + rise * 0.7 + phase) * (1 + rise * 0.25);
            const d = Math.abs(x - (cx + sway));
            v = Math.max(v, Math.max(0, 1.4 - d) * (0.55 + 0.45 * Math.sin(t * 0.4 + phase + y)));
          }
          const fade = y / STEAM_ROWS; // thinner near the top
          row += CHARS[Math.min(CHARS.length - 1, Math.floor(v * fade * CHARS.length * 1.3))];
        }
        rows.push(row);
      }
      el.textContent = [...rows, ...BOWL].join("\n");
    };

    if (reduced) {
      t = 3;
      frame(1000); // draw one still frame
      cancelAnimationFrame(raf);
      return;
    }
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(el);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return <pre ref={ref} aria-hidden="true" className={className} />;
}
