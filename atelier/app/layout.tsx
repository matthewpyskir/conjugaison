import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/spectral/400.css";
import "@fontsource/spectral/500.css";
import "@fontsource-variable/commissioner/wght.css";
import "./globals.css";
import { ServiceWorker } from "@/components/service-worker";

export const metadata: Metadata = {
  title: { default: "Polyglot Atelier", template: "%s · Polyglot Atelier" },
  description: "A private study for languages.",
  robots: { index: false, follow: false },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Atelier", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f8f5ec" }, { media: "(prefers-color-scheme: dark)", color: "#171a18" }],
};
export default function Root({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}<ServiceWorker /></body></html>;
}
