import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Clove Colors — Palettes you can actually ship",
    template: "%s · Clove Colors",
  },
  description: "Generate expressive palettes, turn them into accessible color systems, preview them on real interfaces, and export production-ready tokens.",
  applicationName: "Clove Colors",
  category: "Design tools",
  openGraph: {
    type: "website",
    siteName: "Clove Colors",
    title: "Clove Colors — Palettes you can actually ship",
    description: "A color workbench for designers and developers.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("h-full antialiased", "font-sans", geist.variable)} data-scroll-behavior="smooth">
      <body className="min-h-full">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
