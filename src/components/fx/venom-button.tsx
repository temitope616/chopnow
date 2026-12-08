import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * "Venom" button: liquid blobs drip from the edges on hover/focus, merged into
 * the button by an SVG goo filter. Pure CSS (see .venom in globals.css);
 * reduced motion shows a plain button.
 */
export function VenomButton({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <svg aria-hidden="true" className="absolute size-0">
        <filter id="venom-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      <Link
        href={href}
        className="venom relative inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg px-7 text-[0.9375rem] font-semibold text-pepper-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span aria-hidden="true" className="venom-goo absolute inset-0">
          <span className="absolute inset-0 rounded-lg bg-pepper" />
          {[18, 42, 66, 84].map((left, i) => (
            <span
              key={left}
              className="venom-drip absolute top-1/2 size-5 rounded-full bg-pepper"
              style={{
                left: `${left}%`,
                transitionDelay: `${i * 60}ms`,
                ["--drop" as string]: i % 2 ? "-30px" : "30px",
              }}
            />
          ))}
        </span>
        <span className="relative">{children}</span>
      </Link>
    </span>
  );
}
