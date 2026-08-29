import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "EthioERP Pro - Manage. Automate. Grow.",
    template: "%s | EthioERP Pro",
  },
  description:
    "EthioERP Pro is a production-ready enterprise resource planning platform for Ethiopian businesses, SMEs, NGOs, schools and institutions. Manage. Automate. Grow.",
  applicationName: "EthioERP Pro",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ),
  openGraph: {
    type: "website",
    title: "EthioERP Pro - Manage. Automate. Grow.",
    description:
      "Run your organization smarter — accounting, inventory, sales, HR and payroll for Ethiopian organizations.",
    siteName: "EthioERP Pro",
  },
  twitter: {
    card: "summary_large_image",
    title: "EthioERP Pro - Manage. Automate. Grow.",
    description: "Run your organization smarter with EthioERP Pro.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
