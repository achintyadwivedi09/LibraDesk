import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ClientOnly } from "@/components/shared/client-only"; // Import ClientOnly

export const metadata: Metadata = {
  title: "LibraDesk - Empowering Smart Libraries",
  description: "A Modern Library Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* Use GeistSans.variable directly from the import */}
      <body className={`${GeistSans.variable} font-sans antialiased`} suppressHydrationWarning>
        {/* Wrap children in ClientOnly to defer rendering until client-side mount */}
        <ClientOnly>
          {children}
        </ClientOnly>
        <Toaster /> {/* Toaster remains outside ClientOnly as it handles its own client-side logic */}
      </body>
    </html>
  );
}
