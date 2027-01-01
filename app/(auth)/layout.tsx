import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import SceneLazy from "@/components/scene-lazy";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative grid min-h-dvh lg:grid-cols-2">
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-6"><Logo /><ThemeToggle /></header>
      <section className="relative hidden overflow-hidden lg:block">
        <div className="grid-bg absolute inset-0" />
        <SceneLazy className="absolute inset-0" />
        <div className="absolute bottom-12 left-12 max-w-md">
          <p className="text-3xl leading-tight">Inspections, SPC, CAPA and traceability — one connected quality record.</p>
          <p className="mt-3 text-sm text-muted-foreground">Every new workspace starts on Starter with a 14-day free trial.</p>
        </div>
      </section>
      <section className="flex items-center justify-center px-4 py-24">{children}</section>
    </main>
  );
}
