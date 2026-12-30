import '../styles/globals.css';
import { SessionProvider } from 'next-auth/react';
import type { AppProps } from 'next/app';
import CaroBackdrop from '../components/CaroBackdrop';
import SkyBackdrop from '../components/SkyBackdrop';

export default function App({ Component, pageProps, router }: AppProps) {
  return (
    <SessionProvider session={pageProps.session}>
      <SkyBackdrop full={router.pathname === '/'} />
      <CaroBackdrop full={router.pathname === '/'} />
      <Component {...pageProps} />
    </SessionProvider>
  );
}
