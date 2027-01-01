import type { Metadata } from "next";
import { MyPlans } from "@/components/my-plans";

export const metadata: Metadata = { title: "My Plans" };

export default function Page() {
  return <MyPlans empty />;
}
