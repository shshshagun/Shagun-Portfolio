import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Pixelify_Sans } from "next/font/google";
import Game from "@/components/Game";
import "./globals.css";

const pixel = Pixelify_Sans({ variable: "--font-pixel", subsets: ["latin"] });
const body = Atkinson_Hyperlegible({ variable: "--font-body", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: { default: "Shagun Soni | Full-stack developer", template: "%s | Shagun Soni" },
  description:
    "Portfolio of Shagun Soni, a full-stack developer and AI undergraduate in Indore. Dig down through skills, projects and certifications, or walk around the 3D world.",
};

export const viewport: Viewport = { themeColor: "#1c1712" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pixel.variable} ${body.variable}`} data-time="day" suppressHydrationWarning>
      <body>
        <Game>{children}</Game>
      </body>
    </html>
  );
}
