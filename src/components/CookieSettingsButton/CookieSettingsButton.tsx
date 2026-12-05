'use client';

import { useTranslations } from 'next-intl';

import { openCookieSettings } from '@/helpers/consent';

interface ICookieSettingsButtonProps {
  className?: string;
}

/** Ponownie otwiera baner cookies – zgodę wycofuje się tak łatwo, jak się ją daje. */
export const CookieSettingsButton = ({
  className,
}: ICookieSettingsButtonProps) => {
  const t = useTranslations();

  return (
    <button type='button' className={className} onClick={openCookieSettings}>
      {t('cookieSettings')}
    </button>
  );
};
