import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuincenaFlow · Finanzas Personales",
  description:
    "Controla tus quincenas (15 y 30), apartados fijos, gastos variables y metas de ahorro con estilo Liquid Glass.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "QuincenaFlow",
  },
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#070b14",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="font-sans antialiased selection:bg-sky-500/30 selection:text-sky-100">
        <div className="ambient-mesh" aria-hidden="true" />
        <div className="relative z-10 min-h-dvh">{children}</div>
      </body>
    </html>
  );
}
