'use client';

import { CSSProperties, useState } from 'react';

import { useTranslations } from 'next-intl';

import { CONSENT_ACCEPTED } from '@/helpers/consent';
import { useConsent } from '@/hooks/useConsent';

import stylesCss from './styles.module.scss';

const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

interface IGoogleMapComponentProps {
  location: string;
  styles: CSSProperties;
  zoom?: number;
}

/**
 * Osadzona mapa łączy się z Google już przy wczytaniu (adres IP, pliki
 * Google), więc ładujemy ją dopiero po zgodzie z banera albo po kliknięciu
 * „Pokaż mapę”. Do tego czasu stoi zaślepka o tych samych wymiarach.
 */
export const GoogleMapComponent = ({
  location,
  styles = {},
  zoom = 12,
}: IGoogleMapComponentProps) => {
  const t = useTranslations();
  const consent = useConsent();
  const [revealed, setRevealed] = useState(false);

  const showMap = revealed || consent === CONSENT_ACCEPTED;

  return (
    <div className={stylesCss['map-wrapper']}>
      {showMap ? (
        <iframe
          title='FortGuns Google Map'
          width='600'
          height='450'
          style={styles}
          loading='lazy'
          allowFullScreen
          referrerPolicy='no-referrer-when-downgrade'
          src={`https://www.google.com/maps/embed/v1/place?key=${googleMapsApiKey}&q=${location}&zoom=${zoom}`}
        ></iframe>
      ) : (
        <div className={stylesCss['map-placeholder']} style={styles}>
          <p className={stylesCss['map-placeholder-text']}>
            {t('mapConsentText')}
          </p>
          <button
            type='button'
            className={stylesCss['map-placeholder-button']}
            onClick={() => setRevealed(true)}
          >
            {t('mapConsentButton')}
          </button>
        </div>
      )}
    </div>
  );
};
