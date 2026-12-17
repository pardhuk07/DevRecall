import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DevRecall — Forensic Incident & Memory Platform",
  description:
    "Every bug leaves a trace. Every fix becomes knowledge. AI debugging agent powered by Groq and Hindsight persistent memory.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#080D0C] text-[#F0F5F0] antialiased selection:bg-[#C5F36B]/25 selection:text-[#F0F5F0]">
        {children}
      </body>
    </html>
  );
}
