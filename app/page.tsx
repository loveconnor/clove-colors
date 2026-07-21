import { Workbench } from "@/components/workbench";
import type { Metadata } from "next";
import { decodeRecipe } from "@/lib/color/share";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const shared = Boolean((await searchParams).v);
  return {
    alternates: { canonical: "/" },
    robots: shared ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => { if (typeof value === "string") params.set(key, value); });
  const hasSharedPalette = params.has("v");
  const decoded = decodeRecipe(params);
  const softwareApplication = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Clove Colors",
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: "A free color palette and design-token workbench for designers and developers.",
  };

  return (
    <main id="main-content" className="workbench-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplication) }} />
      <Workbench initialRecipe={decoded.recipe} initialError={decoded.error} preferInitialRecipe={hasSharedPalette} />
    </main>
  );
}
