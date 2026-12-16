"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CreditCard, RotateCcw, Star } from "lucide-react";
import { toast } from "sonner";
import { reorderLines, submitReview, cancelMyOrder, payOrderNow } from "@/app/(marketing)/orders/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { useCartStore } from "@/features/cart/store";
import { cn } from "@/lib/utils";

export function ReorderButton({ orderNumber, size = "default" }: { orderNumber: string; size?: "default" | "sm" }) {
  const router = useRouter();
  const clear = useCartStore((s) => s.clear);
  const add = useCartStore((s) => s.add);
  const [pending, start] = useTransition();
  return (
    <Button
      variant="pepper"
      size={size}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await reorderLines(orderNumber);
          if (!res.ok) return void toast.error(res.message);
          if (res.lines.length === 0) return void toast.error("None of those meals are available right now.");
          clear();
          for (const line of res.lines) add(res.restaurantId, line);
          if (res.skipped)
            toast.info(
              `${res.skipped} item${res.skipped === 1 ? " isn't" : "s aren't"} available any more and ${res.skipped === 1 ? "was" : "were"} left out.`,
            );
          router.push("/cart");
        })
      }
    >
      {pending ? <Spinner /> : <RotateCcw data-icon="inline-start" />}
      Order again
    </Button>
  );
}

export function CancelOrderButton({ orderNumber }: { orderNumber: string }) {
  return (
    <ConfirmAction
      action={cancelMyOrder}
      fields={{ orderNumber }}
      label="Cancel order"
      size="default"
      title="Cancel this order?"
      description="The restaurant hasn't confirmed it yet, so you can still cancel."
      reason={{ label: "Reason (optional)" }}
      confirmLabel="Cancel order"
      destructive
    />
  );
}

export function ReviewForm({ orderNumber, restaurantName }: { orderNumber: string; restaurantName: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [pending, start] = useTransition();
  const labels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

  return (
    <form
      className="rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.set("orderNumber", orderNumber);
        fd.set("rating", String(rating));
        if (comment.trim()) fd.set("comment", comment);
        start(async () => {
          const res = await submitReview(null, fd);
          if (res.ok) {
            toast.success(res.message ?? "Thanks!");
            router.refresh();
          } else toast.error(res.error);
        });
      }}
    >
      <h2 className="font-sans text-base font-semibold tracking-normal">How was {restaurantName}?</h2>
      <div
        className="mt-3 flex items-center gap-1"
        role="radiogroup"
        aria-label="Rating"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}, ${labels[n]}`}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            className="rounded p-1 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Star
              className={cn("size-7", (hover || rating) >= n ? "fill-pepper text-pepper" : "text-muted-foreground")}
            />
          </button>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">{labels[hover || rating]}</span>
      </div>
      <Textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="What did you enjoy? (optional)"
        className="mt-3"
        aria-label="Your review"
      />
      <Button type="submit" className="mt-3" disabled={!rating || pending}>
        {pending && <Spinner />} Post review
      </Button>
    </form>
  );
}

/** Sends the customer back to Paystack for an unpaid online order. */
export function PayNowButton({ orderNumber }: { orderNumber: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="pepper"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const fd = new FormData();
          fd.set("orderNumber", orderNumber);
          const res = await payOrderNow(null, fd);
          if (!res.ok) return void toast.error(res.error);
          if (res.redirectTo) window.location.href = res.redirectTo;
        })
      }
    >
      {pending ? <Spinner /> : <CreditCard data-icon="inline-start" />}
      Pay now
    </Button>
  );
}
