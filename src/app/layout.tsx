import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import "./globals.css";








export const metadata: Metadata = {
  title: "PosBunda — Aplikasi Kesehatan Balita Desa Pedawang",
  description:
    "PosBunda membantu kader posyandu memantau tumbuh kembang balita, mencegah stunting, dan merekam data posyandu secara digital.",
  openGraph: {
    title: "PosBunda — Kesehatan Balita Digital",
    description: "Pencegahan stunting dan buku rekam posyandu balita digital.",
    type: "website",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='id'>
      <body className='antialiased'>
        {children}

        <Toaster
          position='top-right'
          toastOptions={{
            duration: 3000,
            style: {
              background: "#ffffff",
              color: "#1e293b",
            },
          }}
        />
      </body>
    </html>
  );
}
