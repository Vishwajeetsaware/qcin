import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl place-content-center gap-6 px-6 text-center">
      <div className="mx-auto"><Logo /></div>
      <h1 className="text-5xl">Page not found</h1>
      <p className="text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/">Home</Link></Button>
        <Button variant="outline" asChild><Link href="/solutions">Solutions</Link></Button>
        <Button variant="outline" asChild><Link href="/resources">Guides</Link></Button>
      </div>
    </main>
  );
}
