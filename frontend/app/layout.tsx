import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mini ChatGPT",
  description: "A minimal ChatGPT clone",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body className="bg-emerald-50 text-gray-900">{children}</body>
    </html>
  );
}
