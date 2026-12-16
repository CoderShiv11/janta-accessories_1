import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/context/ToastContext";

export const metadata: Metadata = {
  title: "Janta Accessories | Mobile Accessories & Gadgets",
  description:
    "Mobile Accessories | Gadgets | Best Service — Lakdi Chowk, Ring Rd, Near Juice Farm, Hadco Colony, Phaltan, Maharashtra 415523, India.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-950 text-slate-900 antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
