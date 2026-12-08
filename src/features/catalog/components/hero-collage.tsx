"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/**
 * "Exploded" hero collage: real dish photos float at different depths and
 * drift apart as the page scrolls (parallax). Decorative; illustrative photos.
 */
const PLATES = [
  {
    src: "/food/jollof.webp",
    alt: "Jollof rice",
    cls: "left-[8%] top-[6%] w-[52%] z-20 rotate-[-4deg]",
    depth: -40,
    delay: 0,
  },
  {
    src: "/food/suya.webp",
    alt: "Beef suya",
    cls: "right-[0%] top-[0%] w-[42%] z-10 rotate-[6deg]",
    depth: -90,
    delay: 0.08,
  },
  {
    src: "/food/egusi.webp",
    alt: "Pounded yam and egusi",
    cls: "right-[4%] bottom-[6%] w-[46%] z-30 rotate-[3deg]",
    depth: -20,
    delay: 0.16,
  },
  {
    src: "/food/shawarma.webp",
    alt: "Chicken shawarma",
    cls: "left-[0%] bottom-[0%] w-[40%] z-10 rotate-[-7deg]",
    depth: -110,
    delay: 0.24,
  },
];

function Plate({
  p,
  progress,
  reduce,
}: {
  p: (typeof PLATES)[number];
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  reduce: boolean | null;
}) {
  const y = useTransform(progress, [0, 1], [0, reduce ? 0 : p.depth]);
  return (
    <motion.div
      className={`absolute aspect-[4/3] overflow-hidden rounded-2xl border-4 border-card shadow-[0_24px_50px_-18px_rgb(0_0_0/0.45)] ${p.cls}`}
      style={{ y }}
      initial={reduce ? false : { opacity: 0, scale: 0.85, y: 30 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 140, damping: 18, delay: p.delay }}
      whileHover={reduce ? undefined : { scale: 1.05, rotate: 0, zIndex: 50 }}
    >
      <Image
        src={p.src}
        alt={p.alt}
        fill
        sizes="(max-width: 1024px) 50vw, 25vw"
        className="object-cover"
        priority={p.delay === 0}
      />
    </motion.div>
  );
}

export function HeroCollage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  return (
    <div
      ref={ref}
      className="relative mx-auto aspect-[5/4] w-full max-w-xl"
      aria-label="Popular dishes on ChopNow (illustrative photos)"
      role="img"
    >
      {/* animated glow */}
      <div
        aria-hidden="true"
        className="absolute inset-[10%] animate-[pulse_6s_ease-in-out_infinite] rounded-full bg-pepper/25 blur-3xl motion-reduce:animate-none"
      />
      {PLATES.map((p) => (
        <Plate key={p.src} p={p} progress={scrollYProgress} reduce={reduce} />
      ))}
    </div>
  );
}

/** Headline that rises in word by word. */
export function RevealHeadline({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  return (
    <h1 className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] align-bottom" aria-hidden="true">
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.05 * i }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}
