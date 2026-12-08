import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { footerNav, siteConfig, socialLinks } from "@/config/site";
import { Container } from "./container";

export function SiteFooter() {
  const socials = socialLinks.filter((s) => s.href);

  return (
    <footer className="mt-auto bg-primary text-primary-foreground dark:bg-sidebar dark:[--primary-foreground:var(--foreground)]">
      <Container className="grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <div className="flex items-center gap-2">
            <LogoMark className="[&_rect]:fill-primary-foreground/10" />
            <span className="font-display text-xl font-semibold">ChopNow</span>
          </div>
          <p className="mt-3 text-sm text-primary-foreground/75">{siteConfig.tagline}</p>
          <p className="mt-4 text-sm text-primary-foreground/60">
            Now serving {siteConfig.launchCity}. More Nigerian cities soon.
          </p>
        </div>

        {footerNav.map((group) => (
          <div key={group.title}>
            <h2 className="font-sans text-sm font-semibold tracking-normal">{group.title}</h2>
            <ul className="mt-3 space-y-2">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-primary-foreground/75 transition-colors hover:text-primary-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>

      <div className="border-t border-primary-foreground/10">
        <Container className="flex flex-col gap-3 py-5 text-xs text-primary-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {siteConfig.copyrightYear} {siteConfig.name}. All rights reserved.
          </p>
          {socials.length > 0 && (
            <ul className="flex gap-4">
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-primary-foreground">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </div>
    </footer>
  );
}
