import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InsureCore | Insurance Management",
  description: "Digital insurance policy, underwriting and claims management platform."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}