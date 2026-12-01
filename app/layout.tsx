import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppUpdater } from "@/components/AppUpdater";
import { BottomNav } from "@/components/BottomNav";

const body = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Bouffe",
  description: "Nos recettes, nos idées du soir et nos courses anti-gaspi.",
  appleWebApp: { capable: true, title: "Bouffe", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${body.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="mx-auto min-h-dvh max-w-xl pb-28 pt-[env(safe-area-inset-top)]">{children}</div>
        <AppUpdater />
        <BottomNav />
      </body>
    </html>
  );
}
