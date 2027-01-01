import Link from "next/link";

export const Logo = () => (
  <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight" aria-label="QCIN home">
    <img src="/logo-64.png" alt="" width={32} height={32} className="size-8" />
    <span className="text-lg">QCIN</span>
  </Link>
);
