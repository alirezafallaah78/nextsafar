// apps/web/next.config.ts
import type { NextConfig } from 'next';
import { warnEnvOnce } from './src/lib/env';

warnEnvOnce();

const isProd = process.env.NODE_ENV === 'production';
const ALLOW_TS_ERRORS = process.env.NS_ALLOW_TS_ERRORS === '1';

const cspHeader = isProd
  ? [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https: http:",
      "font-src 'self' data:",
      "connect-src 'self' https: wss:",
      "media-src 'self' https:",
      "frame-src 'self' https://www.google.com https://accounts.google.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ')
  : [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https: http: blob:",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https: http:",
      "font-src 'self' data:",
      "connect-src 'self' https: http: ws: wss:",
      "media-src 'self' https: http:",
      "frame-src 'self' https://www.google.com https://accounts.google.com",
      "frame-ancestors 'self'",
    ].join('; ');

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: ALLOW_TS_ERRORS },
  allowedDevOrigins: ['nextsafar.local', 'localhost', '127.0.0.1'],

  images: {
    remotePatterns: [
      { protocol: 'https' as const, hostname: '**.nextsafar.com' },
      { protocol: 'https' as const, hostname: 'images.unsplash.com' },
      ...(isProd ? [] : [
        { protocol: 'http' as const, hostname: 'localhost' },
        { protocol: 'http' as const, hostname: '127.0.0.1' },
        { protocol: 'http' as const, hostname: 'nextsafar.local' },
        { protocol: 'https' as const, hostname: 'nextsafar.local' },
        { protocol: 'http' as const, hostname: '**.nextsafar.local' },
        { protocol: 'https' as const, hostname: '**.nextsafar.local' },
      ]),
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    dangerouslyAllowLocalIP: !isProd,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [50, 70, 75, 80, 85, 90, 100], // ✅ اضافه شد
  },

  async redirects() {
    return [
      { source: '/travel-guides', destination: '/magazine/guide', permanent: true },
      { source: '/travel-guides/:slug*', destination: '/magazine/guide/:slug*', permanent: true },
      { source: '/travel-news', destination: '/magazine/news', permanent: true },
      { source: '/travel-news/:slug*', destination: '/magazine/news/:slug*', permanent: true },
      { source: '/tourism', destination: '/tours', permanent: false },
      { source: '/tourism/:slug*', destination: '/tours', permanent: false },
      { source: '/hotels/online/:path*', destination: '/hotels', permanent: false },
      { source: '/blog', destination: '/destinations', permanent: false },
      
      /* آدرس قدیمی/خام وردپرس روی دامنه فرانت → مسیر استاندارد مجله */
      { source: '/travelnews', destination: '/magazine/news', permanent: true },
      { source: '/travelnews/:slug*', destination: '/magazine/news/:slug*', permanent: true },
      { source: '/news', destination: '/magazine/news', permanent: true },
      { source: '/news/:slug*', destination: '/magazine/news/:slug*', permanent: true },
    ];
  },

  async rewrites() {
    return [
      {
        source: '/wp-content/:path*',
        destination: `${process.env.NEXT_PUBLIC_WP_URL || 'http://nextsafar.local'}/wp-content/:path*`,
      },
    ];
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self), payment=()',
          },
          ...(isProd ? [{
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          }] : []),
          {
            key: 'Content-Security-Policy',
            value: cspHeader,
          },
        ],
      },
    ];
  },

  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
    optimizePackageImports: [
      'lucide-react',
      'date-fns',
      'date-fns-jalali',
    ],
  },

  compiler: {
    removeConsole: isProd ? { exclude: ['error', 'warn'] } : false,
  },

  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;