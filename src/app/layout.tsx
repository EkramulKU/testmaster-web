import type { Metadata } from "next";
import { Hind_Siliguri, Playfair_Display } from "next/font/google";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Test Master Publication | Bank Analytical Skills",
  description:
    "Test Master Publication-এর একমাত্র ও পূর্ণাঙ্গ বই Bank Analytical Skills — নমুনা পৃষ্ঠা দেখুন, ভিডিও দেখুন, অর্ডার করুন এবং অর্ডার ট্র্যাক করুন।",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`${hindSiliguri.variable} ${playfair.variable}`}
    >
      <body className="font-sans antialiased min-h-screen flex flex-col bg-cream text-navy">
        {children}
      </body>
    </html>
  );
}
