import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Analytics } from "@/components/analytics";
import { JsonLd } from "@/components/json-ld";
import { BusinessHelperFab } from "@/components/business-helper-fab";
import { OwnerButton } from "@/components/owner-button";
import { PwaInstall } from "@/components/pwa-install";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/utils";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });

const title = "QCIN – Manufacturing Quality Control Software | SPC, CAPA & Traceability";
const description =
  "QCIN connects digital inspections, SPC, NCR, CAPA, lot traceability, supplier quality and customer quality in one real-time quality management platform for manufacturers.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s | QCIN" },
  description,
  alternates: { canonical: "/" },
  keywords: [
    "manufacturing quality control software", "quality management software", "QMS software", "SPC software", "CAPA software",
    "NCR software", "8D software", "lot traceability software", "ISO 9001 software", "digital inspection app",
    "supplier quality management software", "customer complaint management software", "IATF 16949 software", "AS9100 quality software",
  ],
  openGraph: { type: "website", url: SITE_URL, siteName: "QCIN", title, description, locale: "en_IN" },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true },
  applicationName: "QCIN",
  appleWebApp: { capable: true, title: "QCIN", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  category: "business",
  // Set in Vercel env once Search Console / Bing Webmaster Tools give you a verification token
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#050b1a" }, { color: "#f6f8fb" }],
  viewportFit: "cover",
};

const siteJsonLd = [
  { "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "QCIN", alternateName: "Quality Control Intelligence Network", url: SITE_URL, logo: `${SITE_URL}/icon-512.png`, email: CONTACT_EMAIL,
    address: { "@type": "PostalAddress", addressLocality: "Silvassa", addressRegion: "Dadra and Nagar Haveli", addressCountry: "IN" } },
  { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "QCIN", url: SITE_URL, inLanguage: "en", publisher: { "@id": `${SITE_URL}/#organization` } },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${display.variable}`}>
      <body className="min-h-dvh font-sans">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange={false}>
          {children}
          <PwaInstall />
          <OwnerButton />
          <BusinessHelperFab />
        </ThemeProvider>
        <JsonLd data={siteJsonLd} />
        <Analytics />
      </body>
    </html>
  );
}
