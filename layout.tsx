import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"SalonQ | Smart Salon Queue",description:"Book salon visits and follow the live queue."};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body>{children}</body></html>;
}