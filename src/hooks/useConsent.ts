'use client';

import { useEffect, useState } from 'react';

import {
  CONSENT_CHANGE_EVENT,
  readConsent,
  TConsentValue,
} from '@/helpers/consent';

/**
 * Aktualny stan zgody na cookies. Na serwerze i przy pierwszym renderze
 * zawsze `undefined` – dzięki temu HTML z serwera nigdy nie zawiera
 * skryptów Google, a hydratacja się nie rozjeżdża.
 */
export const useConsent = (): TConsentValue => {
  const [consent, setConsent] = useState<TConsentValue>(undefined);

  useEffect(() => {
    setConsent(readConsent());

    const handleChange = (event: Event) => {
      setConsent((event as CustomEvent<TConsentValue>).detail);
    };

    window.addEventListener(CONSENT_CHANGE_EVENT, handleChange);

    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, handleChange);
  }, []);

  return consent;
};
