import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AQERA — Dashboard',
  description: "AQERA — missions cashback et marketplace de cartes-cadeaux.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
