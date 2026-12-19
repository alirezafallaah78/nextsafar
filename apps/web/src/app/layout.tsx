import type { Metadata } from 'next';
import './globals.css';

import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import MobileDock, { MobileDockProvider } from '@/components/layout/MobileDock';
import AuthModal from '@/components/auth/AuthModal';

import { AuthProvider } from '@/lib/auth/AuthProvider';
import { AuthModalProvider } from '@/lib/auth/AuthModalProvider';
import { getMenus } from '@/lib/api/menu';

import { Suspense } from 'react';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://nextsafar.com'),
  title: {
    default: 'سفر بعدی | رزرو هتل، تور، ویزا و بلیط',
    template: '%s | سفر بعدی ایرانیان',
  },
  description: 'بهترین قیمت هتل، تور، ویزا و بلیط پرواز در سفر بعدی ایرانیان.',
  keywords: ['هتل', 'تور', 'ویزا', 'بلیط پرواز', 'سفر', 'گردشگری'],
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    siteName: 'سفر بعدی ایرانیان',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mainMenuItems, secMenuItems, mobileMenuItems] = await Promise.all([
    getMenus('mainmenu'),
    getMenus('secmenu'),
    getMenus('mobilemenu'),
  ]);

  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/IRANSansX-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="antialiased bg-white text-text min-h-screen flex flex-col">
        <AuthProvider initial={null}>
          <AuthModalProvider>
            <MobileDockProvider menuItems={mobileMenuItems.length > 0 ? mobileMenuItems : mainMenuItems}>
              <Suspense fallback={null}>
                <Header
                  mainMenuItems={mainMenuItems}
                  secMenuItems={secMenuItems}
                  mobileMenuItems={mobileMenuItems}
                />
              </Suspense>
              <main className="flex-1">{children}</main>
              <Footer />
              <MobileDock />
              <AuthModal />
            </MobileDockProvider>
          </AuthModalProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
