
import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "SalonQ",
  description: "Smart Salon Queue and Booking",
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
