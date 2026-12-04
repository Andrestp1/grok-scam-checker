import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "Scam Checker: is this message a scam?";
const description =
  "Paste a suspicious DM, text, email or link. Get a verdict, the red flags (with the exact phrases), and what to do next. Free, private, built with Grok.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary", title, description, creator: "@AndresToledoUS" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
