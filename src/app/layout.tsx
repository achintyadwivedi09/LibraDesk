import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans"; // Corrected import for Geist Sans
import "./globals.css";
import { Toaster } from "@/components/ui/toaster"; // Added Toaster for notifications

// GeistSans is an object, not a function to be called.
// Access its properties like .variable directly.

export const metadata: Metadata = {
  title: "LibraDesk - Empowering Smart Libraries", // Updated title
  description: "A Modern Library Management System", // Updated description
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning> {/* Added suppressHydrationWarning to html tag */}
      {/* Use GeistSans.variable directly from the import */}
      <body className={`${GeistSans.variable} font-sans antialiased`} suppressHydrationWarning> {/* Added suppressHydrationWarning to body tag */}
        {children}
        <Toaster /> {/* Added Toaster */}
      </body>
    </html>
  );
}
