/** Re-mounts on every navigation, so each page fades in gently. */
export default function MarketingTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
