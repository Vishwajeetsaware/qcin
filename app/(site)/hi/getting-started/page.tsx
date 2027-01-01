import { GuidePage, guideMetadata } from "@/components/guide-page";

export const metadata = guideMetadata("hi");

export default function Page() {
  return <GuidePage lang="hi" />;
}
