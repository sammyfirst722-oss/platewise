import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "Platewise — Food log",
  description: "Scan food, review portions, and keep a daily nutrition log.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/platewise.png", apple: "/platewise-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Platewise" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f7f1", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
