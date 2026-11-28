import { cn } from "@/lib/utils";

/** Page-width wrapper: 16px gutters on phones, 1200px max content width. */
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8", className)} {...props} />;
}
