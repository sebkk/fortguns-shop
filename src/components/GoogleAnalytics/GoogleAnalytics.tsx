'use client';

import Script from 'next/script';

import { CONSENT_ACCEPTED } from '@/helpers/consent';
import { useConsent } from '@/hooks/useConsent';

interface GoogleAnalyticsProps {
  measurementId: string;
}

/**
 * Google Analytics ładuje się wyłącznie po kliknięciu „Akceptuję” w banerze.
 * Wcześniej skrypt wczytywał się zawsze, a przy odmowie Consent Mode i tak
 * wysyłał do Google pingi bez cookies – polityka prywatności obiecuje
 * analitykę dopiero po zgodzie, więc przed nią nie leci nic.
 */
const GoogleAnalytics = ({ measurementId }: GoogleAnalyticsProps) => {
  const consent = useConsent();

  if (consent !== CONSENT_ACCEPTED) return null;

  return (
    <>
      <Script
        strategy='afterInteractive'
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
      />
      <Script
        id='google-analytics'
        strategy='afterInteractive'
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}

            // Zgoda na statystyki jest już udzielona; reklamy pozostają wyłączone.
            gtag('consent', 'default', {
              'analytics_storage': 'granted',
              'ad_storage': 'denied',
              'ad_user_data': 'denied',
              'ad_personalization': 'denied',
              'functionality_storage': 'denied',
              'personalization_storage': 'denied',
              'security_storage': 'granted'
            });

            gtag('js', new Date());
            gtag('config', '${measurementId}', {
              page_title: document.title,
              page_location: window.location.href,
            });
          `,
        }}
      />
    </>
  );
};

export default GoogleAnalytics;
