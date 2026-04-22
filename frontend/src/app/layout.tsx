import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hit Music Factory — Turn Vibes Into Hits",
  description: "AI-powered commercial song generation. Bollywood, Hip-Hop, Devotional, Pop, and more.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ margin: 0, padding: 0, fontFamily: "var(--f-body)", background: "var(--paper)", color: "var(--ink)" }}>
        {children}
      </body>
    </html>
  );
}
