import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ElectricField from "./components/ElectricField";
import MouseSparks from "./components/MouseSparks";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: { default: "Al Haroon Hardware | Inventory Workspace", template: "%s | Al Haroon Hardware" },
  description: "Manage your hardware inventory, purchases, supplier bills and contacts in one workspace.",
  icons: {
    icon: [{ url: "/icon.webp?v=2", type: "image/webp" }],
    apple: [{ url: "/icon.webp?v=2", type: "image/webp" }],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ElectricField />
        {children}
        <MouseSparks />
      </body>
    </html>
  );
}
