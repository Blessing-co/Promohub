import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "PromoFinder | Ghana discounts and offers",
  description: "Compare discounts, sale prices and special offers from Ghanaian retailers in one place."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}