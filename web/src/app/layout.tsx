import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import './globals.css';

export const metadata: Metadata = {
  title: 'GymBroz — Train harder. Track smarter. Grow stronger.',
  description:
    'Your workouts, personal records and progress. Everything you need to become stronger, in one place. Available on iOS & Android.',
  icons: {
    icon: '/gymbro-icon.png',
    apple: '/gymbro-icon.png',
  },
  openGraph: {
    title: 'GymBroz — Train harder. Track smarter. Grow stronger.',
    description:
      'Your workouts, personal records and progress. Everything you need to become stronger, in one place.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@600;700;800&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary">
        <div className="min-h-screen flex flex-col overflow-x-clip">
          <Navbar />
          <main id="top" className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
