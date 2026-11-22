import "./globals.css";
import SiteHeader from "@/components/SiteHeader";

export const metadata = { title: "MediChannel", description: "Lanka Care Hospital channelling and appointments" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
