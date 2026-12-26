import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { HashRedirectGuard } from '@/components/HashRedirectGuard';
import { AppShell } from '@/components/layout/AppShell';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://campusmarket-uidt.com'),
  title: {
    default: 'Campus Market — Marketplace Étudiante UIDT Thiès | Livraison en Chambre',
    template: '%s | Campus Market UIDT',
  },
  description:
    "Campus Market : La 1ère marketplace des étudiants de l'UIDT Thiès. Commandez repas chauds, vêtements, fournitures et accessoires livrés directement dans votre chambre ou pavillon !",
  keywords: [
    'Campus Market',
    'Campus Market UIDT',
    'Marketplace UIDT',
    'Université Iba Der Thiam',
    'Thiès',
    'livraison chambre campus Thiès',
    'e-commerce étudiant UIDT',
  ],
  authors: [{ name: 'Campus Market - Université Iba Der Thiam de Thiès' }],
  manifest: '/manifest.json',
  icons: {
    icon: '/assets/logo.webp',
    apple: '/assets/logo-192x192.png',
  },
  openGraph: {
    type: 'website',
    locale: 'fr_SN',
    siteName: 'Campus Market UIDT',
    title: 'Campus Market — Marketplace Étudiante UIDT Thiès | Livraison en Chambre',
    description:
      "Commandez vos plats chauds, friperie, fournitures et accessoires livrés directement dans votre chambre à l'Université Iba Der Thiam de Thiès.",
    url: 'https://campusmarket-uidt.com/',
    images: [
      {
        url: '/assets/logo-512x512.png',
        width: 512,
        height: 512,
        alt: 'Logo officiel de Campus Market UIDT',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Campus Market — Marketplace Étudiante UIDT Thiès',
    description:
      "Commandez repas chauds, friperie, fournitures et accessoires livrés directement dans votre chambre à l'UIDT Thiès.",
    images: ['/assets/logo-512x512.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1D4ED8' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1120' },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('cm_theme')||'system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(d){r.classList.add('dark');r.style.colorScheme='dark';}else{r.classList.remove('dark');r.style.colorScheme='light';}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full bg-background" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
        />
      </head>
      <body className="min-h-full bg-background text-slate-900 font-sans antialiased">
        <HashRedirectGuard />
        <AppShell>{children}</AppShell>
        <Analytics />
      </body>
    </html>
  );
}
