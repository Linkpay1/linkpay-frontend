import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Nav from "@/components/navigation/Nav";

export const metadata: Metadata = {
  title: "LinkPay – Pay without limits",
  description: "An interconnected digital payment ecosystem for people and businesses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface-2 text-charcoal-800">
        <Suspense fallback={null}>
          <Nav />
        </Suspense>
        <main className="mx-auto max-w-6xl px-4 py-8 pb-24 md:pb-8">{children}</main>
      </body>
    </html>
  );
}
