import type { Metadata } from "next";
import { Inter } from "next/font/google";

import "./globals.css";

import { Toaster } from "@/components/ui/toaster";
import { Providers } from "./providers";

const inter = Inter({ subsets: ["latin"] });

// Helper function to ensure URL has protocol
function getBaseUrl(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
    return "http://localhost:3000";
  }
  // If URL already has protocol, use it as-is
  if (appUrl.startsWith("http://") || appUrl.startsWith("https://")) {
    return appUrl;
  }
  // Otherwise, add https:// protocol
  return `https://${appUrl}`;
}

export const metadata: Metadata = {
  title: "IceBreaker | Academic Outreach Automation",
  description:
    "Automate academic outreach with AI-assisted resume parsing, Gmail approvals, and rate-limited email sending.",
  metadataBase: new URL(getBaseUrl()),
  openGraph: {
    title: "IceBreaker",
    description: "AI-assisted academic outreach automation.",
    type: "website"
  }
};

type RootLayoutProps = {
  children: React.ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
