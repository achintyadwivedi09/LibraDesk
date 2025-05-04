import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans"; // Corrected import for Geist Sans
import "./globals.css";
import { Toaster } from "@/components/ui/toaster"; // Added Toaster for notifications

const geistSans = GeistSans({ // Use GeistSans from the correct import
  variable: "--font-geist-sans",
  // Removed subsets as it's not typically needed or configured this way for Geist fonts
});

// Removed Geist_Mono as it wasn't explicitly used or requested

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
    <html lang="en">
      <body className={`${geistSans.variable} font-sans antialiased`}> {/* Added font-sans utility class */}
        {children}
        <Toaster /> {/* Added Toaster */}
      </body>
    </html>
  );
}
