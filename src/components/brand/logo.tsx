import Link from "next/link";
import { cn } from "@/lib/utils";

/** Bowl-with-steam mark. Drawn inline so it inherits colour and stays crisp. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M7 15.5h18a9 9 0 0 1-18 0Z" className="fill-primary-foreground" />
      <path
        d="M12.5 7.5c-1.2 1.4 1.2 2.6 0 4M16.5 6.5c-1.2 1.4 1.2 2.6 0 4M20.5 7.5c-1.2 1.4 1.2 2.6 0 4"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="stroke-pepper"
      />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      aria-label="ChopNow home"
    >
      <LogoMark />
      <span className="font-display text-xl font-semibold tracking-tight text-foreground">
        Chop<span className="text-pepper">Now</span>
      </span>
    </Link>
  );
}
