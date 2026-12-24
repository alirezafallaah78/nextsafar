import type { Metadata } from 'next';
import './globals.css';
import Script from 'next/script';

import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import MobileDock, { MobileDockProvider } from '@/components/layout/MobileDock';
import AuthModal from '@/components/auth/AuthModal';

import { AuthProvider } from '@/lib/auth/AuthProvider';
import { AuthModalProvider } from '@/lib/auth/AuthModalProvider';
import { getMenus } from '@/lib/api/menu';
import { getSiteConfig } from '@/lib/api/site-config';

import { Suspense } from 'react';

export async function generateMetadata(): Promise<Metadata> {
  const cfg = await getSiteConfig();
  const seo = cfg.seo;
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://nextsafar.com';
  const kw = seo.defaultKeywords ? seo.defaultKeywords.split(/[,،]/).map((s) => s.trim()).filter(Boolean) : undefined;
  return {
    metadataBase: new URL(base),
    title: { default: seo.defaultTitle, template: seo.titleTemplate || `%s | ${cfg.site.name}` },
    description: seo.defaultDescription,
    keywords: kw,
    openGraph: { type: 'website', locale: 'fa_IR', siteName: cfg.site.name, title: seo.defaultTitle, description: seo.defaultDescription, images: seo.ogImage ? [seo.ogImage] : undefined },
    twitter: { card: 'summary_large_image', title: seo.defaultTitle, description: seo.defaultDescription, images: seo.ogImage ? [seo.ogImage] : undefined, site: seo.twitterHandle || undefined },
    verification: seo.googleSearchConsole ? { google: seo.googleSearchConsole } : undefined,
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [mainMenuItems, secMenuItems, mobileMenuItems] = await Promise.all([
    getMenus('mainmenu'),
    getMenus('secmenu'),
    getMenus('mobilemenu'),
  ]);
  const cfg = await getSiteConfig();
  const ga = cfg.seo.googleAnalyticsId;

  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/IRANSansX-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/IRANSansX-Bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="antialiased bg-white text-text min-h-screen flex flex-col">
        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`}</Script>
          </>
        )}
        <AuthProvider initial={null}>
          <AuthModalProvider>
            <MobileDockProvider menuItems={mobileMenuItems.length > 0 ? mobileMenuItems : mainMenuItems}>
              <Suspense fallback={null}>
                <Header
                  mainMenuItems={mainMenuItems}
                  secMenuItems={secMenuItems}
                  mobileMenuItems={mobileMenuItems}
                  siteName={cfg.site.name}
                  siteNameEn={cfg.site.nameEn}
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
