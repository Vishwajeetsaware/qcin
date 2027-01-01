import { cn } from "@/lib/utils";

export const Card = ({ className, ...p }: React.ComponentProps<"div">) => <div className={cn("glass rounded-lg p-5", className)} {...p} />;
export const CardTitle = ({ className, ...p }: React.ComponentProps<"h3">) => (
  <h3 className={cn("font-sans text-sm font-medium text-muted-foreground", className)} {...p} />
);
