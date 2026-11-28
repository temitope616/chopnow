const swatches = [
  {
    name: "Forest (primary)",
    token: "primary",
    className: "bg-primary",
    hex: "#1F4D3A",
    use: "Primary buttons, nav, footer",
  },
  { name: "Pepper", token: "pepper", className: "bg-pepper", hex: "#E8692A", use: "Add to cart, highlights" },
  {
    name: "Cream (background)",
    token: "background",
    className: "bg-background",
    hex: "#FBF7F0",
    use: "Page background",
  },
  { name: "Sand (muted)", token: "muted", className: "bg-muted", hex: "#F1EADF", use: "Section bands, surfaces" },
  { name: "Card", token: "card", className: "bg-card", hex: "#FFFDF9", use: "Cards, inputs, popovers" },
  { name: "Charcoal (foreground)", token: "foreground", className: "bg-foreground", hex: "#1C1F1D", use: "Body text" },
  { name: "Success", token: "success", className: "bg-success", hex: "#157F3D", use: "Delivered, paid" },
  { name: "Warning", token: "warning", className: "bg-warning", hex: "#A15C07", use: "Awaiting payment" },
  { name: "Destructive", token: "destructive", className: "bg-destructive", hex: "#B42318", use: "Errors, cancel" },
];

export function ColorSwatches() {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {swatches.map((s) => (
        <li key={s.token} className="overflow-hidden rounded-lg border bg-card">
          <div className={`h-16 border-b ${s.className}`} />
          <div className="p-3">
            <p className="text-sm font-medium">{s.name}</p>
            <p className="font-mono text-xs text-muted-foreground">
              {s.token} · {s.hex}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{s.use}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
