"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LAGOS_AREAS } from "@/config/service-areas";
import { deliveryAreaNames } from "@/features/search/actions";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";
import { useLocationStore } from "../store";

export function LocationSelector({ className }: { className?: string }) {
  const hydrated = useHydrated();
  const location = useLocationStore((s) => s.location);
  const setLocation = useLocationStore((s) => s.setLocation);
  const area = hydrated ? location?.area : undefined;
  const router = useRouter();
  // Areas come from the delivery zones in the database; the built-in list shows until they load.
  const [areas, setAreas] = useState<readonly string[]>(LAGOS_AREAS);
  const [loaded, setLoaded] = useState(false);

  return (
    <DropdownMenu
      modal={false}
      onOpenChange={(open) => {
        if (!open || loaded) return;
        setLoaded(true);
        deliveryAreaNames()
          .then((list) => list.length > 0 && setAreas(list))
          .catch(() => setLoaded(false));
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className={cn("max-w-[13rem] justify-start", className)}>
          <MapPin className="text-pepper" />
          <span className="flex min-w-0 flex-col items-start leading-tight">
            <span className="text-[0.6875rem] font-normal text-muted-foreground">Deliver to</span>
            <span className="truncate">{area ? `${area}, Lagos` : "Choose your area"}</span>
          </span>
          <ChevronDown className="ml-auto text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-56">
        <DropdownMenuLabel>Lagos</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={area ?? ""}
          onValueChange={(value) => {
            setLocation({ city: "Lagos", area: value });
            router.refresh(); // re-render server parts so delivery fees match the new area
          }}
        >
          {areas.map((name) => (
            <DropdownMenuRadioItem key={name} value={name}>
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
