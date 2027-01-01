import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TABS = [["/complaints", "Complaints"], ["/complaints/rma", "Returns & warranty"], ["/complaints/customers", "Customer scorecards"]] as const;

export function CsNav({ active, title, subtitle }: { active: string; title: string; subtitle: string }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <Button asChild><Link href="/complaints/new"><Plus />Log complaint</Link></Button>
      </div>
      <nav className="flex gap-1 overflow-x-auto" aria-label="Customer quality">
        {TABS.map(([href, label]) => (
          <Link key={href} href={href} className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition", active === href ? "bg-primary/15 text-primary ring-1 ring-primary/30" : "text-muted-foreground hover:bg-muted")}>
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
