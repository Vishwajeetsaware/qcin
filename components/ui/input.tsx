import { cn } from "@/lib/utils";

export const Input = ({ className, ...p }: React.ComponentProps<"input">) => (
  <input
    className={cn(
      "h-11 w-full rounded-md border bg-background/50 px-3.5 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-4 focus:ring-primary/15",
      className,
    )}
    {...p}
  />
);

export const Label = ({ className, ...p }: React.ComponentProps<"label">) => (
  <label className={cn("text-xs font-medium text-muted-foreground", className)} {...p} />
);
