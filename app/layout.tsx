import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "QR Sign — Tanda Tangan Dokumen, Verifikasi QR",
    template: "%s | QR Sign",
  },
  description:
    "Tanda tangani dokumen PDF/DOCX dan bagikan QR code serta link verifikasi permanen. Gratis, tanpa akun, integritas terjamin dengan hash SHA-256.",
  keywords: [
    "tanda tangan elektronik",
    "qr code",
    "verifikasi dokumen",
    "e-signature",
    "pdf",
    "docx",
  ],
  authors: [{ name: "QR Sign" }],
  creator: "QR Sign",
  publisher: "QR Sign",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "QR Sign",
    title: "QR Sign — Tanda Tangan Dokumen, Verifikasi QR",
    description:
      "Tanda tangani dokumen PDF/DOCX dan bagikan QR code serta link verifikasi permanen. Gratis, tanpa akun, integritas terjamin dengan hash SHA-256.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "QR Sign: tanda tangan dokumen, verifikasi dengan sekali scan",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "QR Sign — Tanda Tangan Dokumen, Verifikasi QR",
    description:
      "Tanda tangani dokumen dan buktikan keasliannya dengan QR code. Gratis, tanpa akun.",
    images: ["/opengraph-image"],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        <Suspense fallback={null}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
