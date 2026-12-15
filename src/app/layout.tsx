import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { en } from "@/i18n/en";
import "./globals.css";
import "@/styles/header.css";
import "@/styles/footer.css";
import "@/styles/button.css";

export const metadata: Metadata = {
  title: {
    default: en.siteName,
    template: `%s | ${en.siteName}`,
  },
  description: en.siteDescription,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="site-shell">
        <Header />
        <main className="site-main" id="main-content" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
