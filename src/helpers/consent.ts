import { getCookieConsentValue } from 'react-cookie-consent';

/**
 * Zgoda na pliki cookies – jedno źródło prawdy dla banera, Google Analytics
 * i mapy Google. Polityka prywatności obiecuje, że analityka i mapa ruszają
 * dopiero po kliknięciu „Akceptuję”, więc wszystko, co łączy się z Google,
 * pyta najpierw tutaj.
 */
export const CONSENT_COOKIE_NAME = 'fortguns-cookie-consent';
export const CONSENT_ACCEPTED = 'accepted';
export const CONSENT_DECLINED = 'declined';

export type TConsentValue =
  | typeof CONSENT_ACCEPTED
  | typeof CONSENT_DECLINED
  | undefined;

export const CONSENT_CHANGE_EVENT = 'fortguns:consent-change';
export const OPEN_COOKIE_SETTINGS_EVENT = 'fortguns:open-cookie-settings';

export const readConsent = (): TConsentValue => {
  if (typeof document === 'undefined') return undefined;

  const value = getCookieConsentValue(CONSENT_COOKIE_NAME);

  return value === CONSENT_ACCEPTED || value === CONSENT_DECLINED
    ? value
    : undefined;
};

export const notifyConsentChange = (value: TConsentValue) => {
  window.dispatchEvent(
    new CustomEvent<TConsentValue>(CONSENT_CHANGE_EVENT, { detail: value }),
  );
};

export const openCookieSettings = () => {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
};

/**
 * Usuwa pliki Google Analytics (_ga, _ga_*) po wycofaniu zgody. Google
 * zapisuje je na domenie z kropką, więc kasujemy każdy wariant domeny.
 */
export const clearAnalyticsCookies = () => {
  const names = document.cookie
    .split(';')
    .map((cookie) => cookie.split('=')[0].trim())
    .filter((name) => name === '_ga' || name.startsWith('_ga_'));

  const host = window.location.hostname;
  const bareHost = host.replace(/^www\./, '');
  const domains = ['', host, `.${host}`, bareHost, `.${bareHost}`];

  names.forEach((name) => {
    domains.forEach((domain) => {
      document.cookie = `${name}=; Max-Age=0; path=/${
        domain ? `; domain=${domain}` : ''
      }`;
    });
  });
};
