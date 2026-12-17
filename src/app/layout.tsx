import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/context/ToastContext";
import { PLATFORM_BRANDING } from "@/lib/branding";

export const metadata: Metadata = {
  title: `${PLATFORM_BRANDING.name} | ${PLATFORM_BRANDING.identity}`,
  description: `${PLATFORM_BRANDING.tagline} Multi-tenant shop management and smart storefront platform by ${PLATFORM_BRANDING.owner}.`,
  icons: {
    icon: PLATFORM_BRANDING.logoPath,
    apple: PLATFORM_BRANDING.logoPath,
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
        className="min-h-screen bg-slate-950 text-slate-900 antialiased"
      >
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
