import type { Metadata } from "next";
import { Montserrat, Playfair_Display, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import CustomCursor from "@/components/fx/CustomCursor";
import { introScript } from "@/components/fx/intro";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "OAK VIZ | Fotografia Corporativa, Imobiliária e de Casamento",
  description: "Fotografia e vídeo para marcas, eventos corporativos, imóveis e casamentos, com sensibilidade e precisão cinematográfica",
  other: {
    "color-scheme": "light only"
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body
        className={`${montserrat.variable} ${playfair.variable} ${cormorant.variable} antialiased bg-[#F8F6E5] text-[#1B0F03]`}
      >
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}
