"use client";

/**
 * Flies a copy of a food photo into the cart icon (any visible element with
 * [data-cart-target]), then makes the icon bounce. Pure visual: the cart
 * itself is updated by the existing store before this runs.
 */
export function flyToCart(source: Element | null) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const target = [...document.querySelectorAll<HTMLElement>("[data-cart-target]")].find(
    (el) => el.offsetParent !== null,
  );
  if (!target) return;
  const to = target.getBoundingClientRect();
  const img = source?.querySelector("img");
  const from = (img ?? source)?.getBoundingClientRect();
  if (!from || from.width === 0) {
    bounce(target);
    return;
  }
  const ghost = document.createElement("div");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    borderRadius: "16px",
    backgroundImage: img ? `url("${img.currentSrc || img.src}")` : "none",
    backgroundColor: "var(--pepper)",
    backgroundSize: "cover",
    backgroundPosition: "center",
    zIndex: "70",
    pointerEvents: "none",
    boxShadow: "0 12px 30px rgb(0 0 0 / .25)",
  });
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const anim = ghost.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1, borderRadius: "16px" },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 80}px) scale(.45)`, opacity: 0.95, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: 0.4, borderRadius: "999px" },
    ],
    { duration: 750, easing: "cubic-bezier(.45,.05,.3,1)" },
  );
  anim.onfinish = () => {
    ghost.remove();
    bounce(target);
  };
}

function bounce(el: HTMLElement) {
  el.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(.92)" }, { transform: "scale(1)" }],
    { duration: 450, easing: "ease-out" },
  );
}
