import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { QueryProvider } from "@/lib/providers/QueryProvider";
import { AuthSessionBootstrap } from "@/components/auth/AuthSessionBootstrap";
import "./globals.css";

const fontUi = Plus_Jakarta_Sans({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const fontDisplay = Sora({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "ShopEase — Genuine PC Parts & Laptops",
    template: "%s | ShopEase",
  },
  description:
    "ShopEase is a Bangladesh-based store for genuine PC components and laptops with official warranty, fast delivery across Bangladesh.",
  openGraph: {
    title: "ShopEase — Genuine PC Parts & Laptops",
    description:
      "Genuine product, official warranty, fast delivery across Bangladesh.",
    type: "website",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "ShopEase — Genuine PC Parts & Laptops",
    description:
      "Genuine product, official warranty, fast delivery across Bangladesh.",
    images: ["/opengraph-image"],
  },
  metadataBase: new URL("http://localhost:3000"),
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontUi.variable} ${fontDisplay.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <AuthSessionBootstrap />
            {children}
          </QueryProvider>
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              style: {
                background: "var(--surface)",
                color: "var(--text)",
                border: "1px solid var(--border)",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
