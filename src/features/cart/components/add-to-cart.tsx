"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { flyToCart } from "@/components/fx/fly-to-cart";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { MAX_QUANTITY, priceLine, type PricedOption } from "../pricing";
import { useCartStore } from "../store";

type Props = {
  restaurantId: string;
  restaurantName: string;
  food: { id: string; name: string; priceKobo: number };
  options: PricedOption[];
  disabledReason?: string;
};

/**
 * Option picker, quantity and notes. The price shown here is a preview using
 * the same rules as the server; the server re-prices everything from the
 * database before any order is placed.
 */
export function AddToCart({ restaurantId, restaurantName, food, options, disabledReason }: Props) {
  const router = useRouter();
  const add = useCartStore((s) => s.add);
  const replaceWith = useCartStore((s) => s.replaceWith);
  const [selected, setSelected] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [confirmReplace, setConfirmReplace] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, PricedOption[]>();
    for (const o of options) map.set(o.groupName, [...(map.get(o.groupName) ?? []), o]);
    return [...map.entries()].map(([name, opts]) => ({
      name,
      options: opts,
      required: opts.some((o) => o.isRequiredGroup),
      max: Math.max(...opts.map((o) => o.maxSelect)),
    }));
  }, [options]);

  const preview = priceLine(
    { foodItemId: food.id, quantity, optionIds: selected },
    { id: food.id, restaurantId, name: food.name, priceKobo: food.priceKobo, isAvailable: true, options },
  );

  function toggle(group: (typeof groups)[number], id: string) {
    setSelected((prev) => {
      const inGroup = group.options.map((o) => o.id);
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (group.max === 1) return [...prev.filter((x) => !inGroup.includes(x)), id]; // radio behaviour
      const count = prev.filter((x) => inGroup.includes(x)).length;
      if (count >= group.max) {
        toast.info(`You can choose up to ${group.max} ${group.name.toLowerCase()}.`);
        return prev;
      }
      return [...prev, id];
    });
  }

  const line = { foodItemId: food.id, quantity, optionIds: selected, note: note.trim() || undefined };

  function done() {
    flyToCart(document.querySelector("[data-food-photo]"));
    toast.success(`${food.name} added to your cart`, {
      action: { label: "View cart", onClick: () => router.push("/cart") },
    });
    setQuantity(1);
    setNote("");
  }

  function onAdd() {
    if (!preview.ok) return toast.error(preview.reason);
    const result = add(restaurantId, line);
    if (!result.ok) return setConfirmReplace(true);
    done();
  }

  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <fieldset key={g.name} className="rounded-xl border bg-card p-4">
          <legend className="sr-only">{g.name}</legend>
          <div className="mb-3 flex items-center justify-between">
            <span className="font-medium">{g.name}</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs",
                g.required ? "bg-pepper-soft text-pepper-strong" : "bg-muted text-muted-foreground",
              )}
            >
              {g.required ? "Required" : "Optional"}
              {g.max > 1 ? ` · up to ${g.max}` : g.required ? " · choose 1" : ""}
            </span>
          </div>
          <div className="grid gap-2">
            {g.options.map((o) => {
              const checked = selected.includes(o.id);
              return (
                <label
                  key={o.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm transition-colors",
                    checked ? "border-primary bg-forest-soft" : "hover:bg-muted/60",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <input
                      type={g.max === 1 ? "radio" : "checkbox"}
                      name={`group-${g.name}`}
                      checked={checked}
                      onChange={() => toggle(g, o.id)}
                      className="size-4 accent-[var(--primary)]"
                    />
                    {o.name}
                  </span>
                  <span className="text-muted-foreground">
                    {o.priceKobo ? `+${formatNaira(o.priceKobo)}` : "Included"}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="grid gap-1.5">
        <label htmlFor="item-note" className="text-sm font-medium">
          Note for the kitchen <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Textarea
          id="item-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="e.g. Less pepper, please"
          rows={2}
        />
      </div>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <div className="flex items-center rounded-full border bg-card">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => q - 1)}
          >
            <Minus />
          </Button>
          <span
            className="w-8 text-center font-medium tabular-nums"
            aria-live="polite"
            aria-label={`Quantity ${quantity}`}
          >
            {quantity}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label="Increase quantity"
            disabled={quantity >= MAX_QUANTITY}
            onClick={() => setQuantity((q) => q + 1)}
          >
            <Plus />
          </Button>
        </div>
        <Button
          type="button"
          variant="pepper"
          size="lg"
          className="flex-1"
          onClick={onAdd}
          disabled={Boolean(disabledReason)}
        >
          {disabledReason ?? (
            <>
              Add to cart
              {preview.ok && <span className="ml-auto tabular-nums">{formatNaira(preview.lineTotalKobo)}</span>}
            </>
          )}
        </Button>
      </div>

      <AlertDialog open={confirmReplace} onOpenChange={setConfirmReplace}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start a new cart?</AlertDialogTitle>
            <AlertDialogDescription>
              Your cart has meals from another restaurant. Each order comes from one restaurant, so we can clear your
              cart and add this meal from {restaurantName}, or you can finish your current order first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my cart</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                replaceWith(restaurantId, line);
                done();
              }}
            >
              Clear cart and add
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
