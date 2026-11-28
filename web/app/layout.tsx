import type { Metadata } from "next";
import { Anton, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/app";
import Header from "@/components/Header";
import Guide from "@/components/Guide";
import SimBanner from "@/components/SimBanner";
import Ticker from "@/components/Ticker";
import Footer from "@/components/Footer";
import Autopilot from "@/components/Autopilot";
import FundBanner from "@/components/FundBanner";

const body = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-body" });
const display = Anton({ subsets: ["latin"], variable: "--font-display", weight: "400" });

// Absolute base for the WhatsApp/OG preview image: the production domain on Vercel.
const site =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined) ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "SwapSafe: buy from strangers without getting scammed",
  description:
    "Escrow link for any OLX, Facebook or WhatsApp deal. Money locked in an Avalanche smart contract, AI scam check, random-juror disputes.",
  twitter: { card: "summary_large_image" },
  openGraph: {
    title: "SwapSafe: buy from strangers without getting scammed",
    description: "Try the 60-second demo: AI flags the fake PS5, your money waits in escrow, a random jury refunds the brick.",
  },
};

export const viewport = { themeColor: "#004250" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-skin="serious" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-screen antialiased">
        <AppProvider>
          <Ticker />
          <Header />
          <SimBanner />
          <FundBanner />
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 pb-36 pt-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_330px] lg:pb-16">
            <main className="min-w-0">{children}</main>
            <Guide />
          </div>
          <Footer />
          <Autopilot />
        </AppProvider>
      </body>
    </html>
  );
}
