import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Poppins, Nunito } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Scheduler — Warm AI Social Media Automation",
  description:
    "Create, schedule, and automate high-performing content across X, LinkedIn, Instagram, and Facebook from one sunlit workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        data-scroll-behavior="smooth"
        className={`${poppins.variable} ${nunito.variable} h-full scroll-smooth antialiased`}
      >
        <body className="min-h-full bg-[#FFF8F3] text-[#2D2A32] font-sans flex flex-col selection:bg-[#FF5A5F]/15 selection:text-[#2D2A32]">
          {children}
          <Toaster position="top-right" richColors />
        </body>
      </html>
    </ClerkProvider>
  );
}
