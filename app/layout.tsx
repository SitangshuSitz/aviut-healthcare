import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

// Apple-style type: Apple devices use their own SF Pro (see fontFamily in tailwind.config.ts);
// everyone else gets Inter, the closest free match. Downloaded at build time and served from our own site.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Aviut Healthcare — Healthcare Hiring Platform",
  description:
    "Aviut Healthcare connects hospitals and clinics with verified healthcare professionals. Post jobs, hire faster, and find your next healthcare role.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
