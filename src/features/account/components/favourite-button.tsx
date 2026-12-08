"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleFavourite } from "@/app/(marketing)/account/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Heart toggle. Signed-out visitors are sent to log in by the server action. */
export function FavouriteButton({
  restaurantId,
  foodItemId,
  initial = false,
  label,
}: {
  restaurantId?: string;
  foodItemId?: string;
  initial?: boolean;
  label: string;
}) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-pressed={on}
      aria-label={on ? `Remove ${label} from favourites` : `Save ${label} to favourites`}
      disabled={pending}
      onClick={() =>
        start(async () => {
          setOn(!on);
          const res = await toggleFavourite({ restaurantId, foodItemId });
          if (!res.ok) {
            setOn(on);
            toast.error("Couldn't update favourites.");
          } else {
            setOn(res.favourite);
            toast.success(res.favourite ? "Saved to favourites" : "Removed from favourites");
          }
        })
      }
      className="rounded-full"
    >
      <Heart className={cn("size-5 transition-transform", on && "scale-110 fill-pepper text-pepper")} />
    </Button>
  );
}
