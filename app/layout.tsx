import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ladri Auto Care | Precision Automotive Repairs & Vehicle Care",
  description:
    "Discover Ladri Auto Care for professional automotive diagnostics, precision mechanical repairs, transmission servicing, and expert vehicle maintenance.",
  applicationName: "Ladri Auto Care",
  openGraph: {
    title: "Ladri Auto Care | The Art of Automotive Precision",
    description:
      "Advanced automotive care, expert diagnostics, and precision engineering that keep you moving.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#080a0b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
