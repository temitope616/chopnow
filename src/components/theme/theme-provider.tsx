"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/** Light / dark / system theme. Adds the `dark` class to <html> before first paint (no flash). */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
