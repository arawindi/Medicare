import "./globals.css";

export const metadata = { title: "MediChannel", description: "Lanka Care Hospital channelling and appointments" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
