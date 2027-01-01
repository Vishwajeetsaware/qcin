// Owner console: deliberately separate from the product UI (no app shell, no site chrome) and never indexed.
export const metadata = { title: "Owner Access Only", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-background">{children}</div>;
}
