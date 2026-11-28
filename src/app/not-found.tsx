import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <Logo />
      <p className="mt-10 text-sm font-medium text-pepper-strong">404</p>
      <h1 className="mt-2 text-3xl font-semibold">This page isn&apos;t on the menu</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        The link may be old, or the page may have moved. Let&apos;s get you back to the food.
      </p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link href="/">Go home</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/explore">Explore food</Link>
        </Button>
      </div>
    </main>
  );
}
