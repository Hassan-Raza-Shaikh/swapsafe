import type { Metadata } from "next";
import { Inter, Space_Grotesk, Baloo_2 } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/app";
import Header from "@/components/Header";
import Guide from "@/components/Guide";
import SimBanner from "@/components/SimBanner";

const body = Inter({ subsets: ["latin"], variable: "--font-body" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", weight: ["500", "600", "700"] });
const fun = Baloo_2({ subsets: ["latin"], variable: "--font-fun", weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: "SwapSafe: buy from strangers without getting scammed",
  description:
    "Escrow link for any OLX, Facebook or WhatsApp deal. Money locked in an Avalanche smart contract, AI scam check, random-juror disputes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-skin="serious" className={`${body.variable} ${display.variable} ${fun.variable}`}>
      <body className="min-h-screen antialiased">
        <AppProvider>
          <Header />
          <SimBanner />
          <div className="mx-auto grid max-w-7xl gap-6 px-4 pb-32 pt-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:pb-12">
            <main className="min-w-0">{children}</main>
            <Guide />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
