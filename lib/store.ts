import { create } from "zustand";
import { persist } from "zustand/middleware";

type Filters = { plant: string; line: string; shift: string; range: 7 | 30 | 90 };
type State = Filters & { sidebarOpen: boolean; set: (f: Partial<Filters & { sidebarOpen: boolean }>) => void };

export const useApp = create<State>()(
  persist((set) => ({ plant: "all", line: "all", shift: "all", range: 30, sidebarOpen: false, set: (f) => set(f) }), {
    name: "qcin-ui",
    partialize: ({ plant, line, shift, range }) => ({ plant, line, shift, range }),
  }),
);
