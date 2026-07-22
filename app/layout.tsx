import type { Metadata } from "next";
import "./globals.css"; // <--- This is the magic line that was likely missing!

export const metadata: Metadata = {
  title: "Logframe Assistant",
  description: "AI-powered logic checker",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}