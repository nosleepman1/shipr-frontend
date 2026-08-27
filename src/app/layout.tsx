import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Shipr — Self-Hosted Multi-Tenant PaaS",
  description: "Deploy and manage containerized applications with dynamic SSL and real-time observability.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-blue-500 selection:text-white`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
