import { Container } from "./container";

/** Simple, readable layout for text pages (about, legal, help). */
export function InfoPage({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 text-lg text-muted-foreground">{intro}</p>}
      <div className="mt-8 space-y-6 leading-relaxed [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li_a]:text-primary [&_li_a]:underline [&_li_a]:underline-offset-4 [&_p]:text-foreground/90 [&_p_a]:text-primary [&_p_a]:underline [&_p_a]:underline-offset-4">
        {children}
      </div>
    </Container>
  );
}
