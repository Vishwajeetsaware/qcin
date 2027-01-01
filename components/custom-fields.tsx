"use client";
import { Input, Label } from "@/components/ui/input";
import type { CustomField, CustomValues } from "@/lib/settings";

const sel = "h-11 w-full rounded-md border bg-background/50 px-3 text-sm outline-none focus:border-primary";

export function CustomFieldInputs({ fields, value, onChange }: { fields: CustomField[]; value: CustomValues; onChange: (v: CustomValues) => void }) {
  if (!fields.length) return null;
  const set = (id: string, v: string) => onChange({ ...value, [id]: v });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => (
        <div key={f.id} className="space-y-1.5">
          <Label htmlFor={`cf-${f.id}`}>{f.label}{f.required && " *"}</Label>
          {f.type === "select" ? (
            <select id={`cf-${f.id}`} className={sel} value={value[f.id] ?? ""} onChange={(e) => set(f.id, e.target.value)}>
              <option value="">—</option>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : <Input id={`cf-${f.id}`} type={f.type} step="any" value={value[f.id] ?? ""} onChange={(e) => set(f.id, e.target.value)} />}
        </div>
      ))}
    </div>
  );
}

export function CustomFieldValues({ fields, values }: { fields: CustomField[]; values: CustomValues | null }) {
  const shown = fields.filter((f) => values?.[f.id]);
  if (!shown.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {shown.map((f) => <div key={f.id}><dt className="text-xs text-muted-foreground">{f.label}</dt><dd className="mt-0.5 truncate text-sm font-medium">{values![f.id]}</dd></div>)}
    </dl>
  );
}
