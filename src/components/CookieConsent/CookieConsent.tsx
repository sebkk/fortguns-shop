'use client';

import { useEffect, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';
import CookieConsent from 'react-cookie-consent';

import {
  clearAnalyticsCookies,
  CONSENT_ACCEPTED,
  CONSENT_COOKIE_NAME,
  CONSENT_DECLINED,
  notifyConsentChange,
  OPEN_COOKIE_SETTINGS_EVENT,
} from '@/helpers/consent';
import { useConsent } from '@/hooks/useConsent';
import { useGoogleAnalytics } from '@/hooks/useGoogleAnalytics';
import { Link } from '@/i18n/navigation';

const CookieConsentComponent = () => {
  const t = useTranslations();
  const { updateConsent } = useGoogleAnalytics();
  const consent = useConsent();

  // Stan sprzed ostatniego kliknięcia – biblioteka zapisuje nową wartość
  // cookie, zanim wywoła onDecline, więc trzymamy poprzednią sami.
  const consentRef = useRef(consent);
  consentRef.current = consent;

  // „Ustawienia cookies” w stopce pokazują baner ponownie, także gdy decyzja
  // już zapadła.
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const handleOpen = () => setReopened(true);

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);

    return () =>
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);
  }, []);

  return (
    <CookieConsent
      location='bottom'
      visible={reopened ? 'show' : 'byCookieValue'}
      buttonText={t('cookieConsentAccept')}
      declineButtonText={t('cookieConsentDecline')}
      enableDeclineButton
      flipButtons
      style={{
        background: '#1c1c1c',
        color: '#dddddd',
        borderTop: '1px solid #242d25',
        padding: '16px 20px',
        fontSize: '14px',
        lineHeight: '1.5',
        zIndex: 9999,
        boxShadow: '0 -2px 10px #0000001a',
      }}
      buttonStyle={{
        background: '#356d35',
        color: '#dddddd',
        border: 'none',
        borderRadius: '4px',
        padding: '8px 16px',
        fontSize: '14px',
        fontWeight: '500',
        cursor: 'pointer',
        margin: '8px',
        transition: 'background-color 0.2s ease',
      }}
      declineButtonStyle={{
        background: 'transparent',
        color: '#ffffffc7',
        border: '1px solid #ffffffc7',
        borderRadius: '4px',
        padding: '8px 16px',
        fontSize: '14px',
        fontWeight: '500',
        cursor: 'pointer',
        marginRight: '8px',
        transition: 'all 0.2s ease',
      }}
      expires={365}
      cookieName={CONSENT_COOKIE_NAME}
      cookieValue={CONSENT_ACCEPTED}
      declineCookieValue={CONSENT_DECLINED}
      onAccept={() => {
        setReopened(false);
        // Google Analytics i mapa nasłuchują tej zmiany i dopiero teraz się ładują.
        notifyConsentChange(CONSENT_ACCEPTED);
      }}
      onDecline={() => {
        setReopened(false);

        if (consentRef.current === CONSENT_ACCEPTED) {
          // Wycofanie wcześniejszej zgody: skrypt Google jest już w pamięci
          // strony, więc wyłączamy go, kasujemy jego pliki i przeładowujemy.
          updateConsent('denied');
          clearAnalyticsCookies();
          window.location.reload();

          return;
        }

        notifyConsentChange(CONSENT_DECLINED);
      }}
    >
      {t('cookieConsentMessage')}{' '}
      <Link
        href='/polityka-prywatnosci'
        style={{ color: '#dddddd', textDecoration: 'underline' }}
      >
        {t('cookieConsentPolicyLink')}
      </Link>
    </CookieConsent>
  );
};

export default CookieConsentComponent;
