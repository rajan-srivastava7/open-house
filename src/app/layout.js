import { Geist, Geist_Mono, Nunito, Poppins, Raleway } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { AuthProvider } from '@/context/AuthContext';
import { scheduleCronJobs } from "@/lib/cron-job";
import { Toaster } from "@/components/ui/sonner";
import "react-phone-number-input/style.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  subsets: ["latin"],
});
const nunito = Nunito({
  variable: "--font-nunito",
  weight: ['200', '300', '400', '500', '600', '700', '800', '900'],
  subsets: ["latin"],
});

const raleway = Raleway({
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-raleway',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-poppins',
  display: 'swap',
})

export const metadata = {
  title: 'Open House Buddy',
  description: 'Real Estate Open House Management System',
    icons: {
    icon: "/logo.png", 
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${raleway.variable} ${poppins.variable} ${nunito.variable} antialiased`}
      >
        <AuthProvider>
          <Suspense fallback={null}>{children}</Suspense>
        </AuthProvider>
        <Toaster />

      </body>
    </html>
  );
}
