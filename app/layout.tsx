import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { cn } from "@/lib/utils";
import "./globals.css";

// Named apart from HonestUI's --font-geist-* defaults so its theme fallback
// (Arial) never wins the cascade over the loaded faces.
const sans = Geist({ subsets: ["latin"], variable: "--font-clove-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-clove-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Clove Colors — Color palette generator",
    template: "%s · Clove Colors",
  },
  description: "Generate palettes, preview light and dark themes, check contrast and export color tokens for CSS, Tailwind or JSON.",
  applicationName: "Clove Colors",
  category: "Design tools",
  openGraph: {
    type: "website",
    siteName: "Clove Colors",
    title: "Clove Colors — Color palette generator",
    description: "A color workbench for designers and developers.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={cn("light h-full antialiased", sans.variable, mono.variable)}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
