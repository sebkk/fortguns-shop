import { OG_FALLBACK_IMAGE, SITE_NAME } from '@/constants/environment';

import { toMetaDescription, toPlainText } from './plainText';

import type { Metadata } from 'next';

/**
 * „1 egzemplarz", „3 egzemplarze", „18 egzemplarzy" — polska odmiana po
 * liczbie. Nastolatki (12, 13, 14) idą z resztą, mimo końcówki 2, 3, 4.
 */
const egzemplarzForm = (count: number): string => {
  const last = count % 10;
  const lastTwo = count % 100;

  if (count === 1) return 'egzemplarz';
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) {
    return 'egzemplarze';
  }

  return 'egzemplarzy';
};

/**
 * Opis zastępczy dla marki, której nikt jeszcze nie opisał w CMS-ie.
 *
 * Osiemnaście stron marek szło do wyszukiwarki bez opisu meta, bo
 * WooCommerce ma to pole puste, a strona nie miała czym go zastąpić. Google
 * dopisuje wtedy własny urywek z treści, zwykle sam nagłówek i nazwy
 * egzemplarzy. Opis składany z prawdziwych danych jest inny dla każdej marki
 * i sam się aktualizuje, gdy zmienia się stan — nie trzeba go pamiętać ani
 * poprawiać. Opis wpisany ręcznie w CMS-ie zawsze ma pierwszeństwo.
 */
const buildFallbackDescription = (
  name?: string,
  productsCount?: number,
): string | undefined => {
  if (!name) return undefined;

  // Nieznana liczba to nie to samo co zero. Kolejne strony listingu marki nie
  // liczą towaru, żeby nie dokładać zapytania do CMS-a przy każdej z nich —
  // i nie wolno im z tego milczenia wywnioskować, że magazyn jest pusty.
  if (productsCount === undefined) {
    return `Broń marki ${name} w sklepie Fortguns k. Dęblina i Puław. Sprawdź dostępne egzemplarze — stan, ceny i zdjęcia każdego z nich.`;
  }

  if (productsCount === 0) {
    return `Broń marki ${name} w sklepie Fortguns k. Dęblina i Puław. Obecnie brak egzemplarzy tej marki na stanie — sprawdź pozostałe marki w ofercie.`;
  }

  return `Broń marki ${name} w sklepie Fortguns — ${productsCount} ${egzemplarzForm(productsCount)} na stanie. Sprawdź stan, ceny i zdjęcia. Oględziny na miejscu k. Dęblina i Puław.`;
};

/**
 * Brand listings are assembled in code rather than in Rank Math, so they miss
 * the Open Graph tags the rest of the site gets from the CMS. WooCommerce does
 * expose a brand image, but nothing in the app reads it and its shape is
 * unverified, so share cards fall back to the shop logo.
 */
export const buildBrandMetadata = (
  brandName?: string,
  brandDescription?: string,
  productsCount?: number,
): Metadata => {
  const name = toPlainText(brandName);
  const description =
    toMetaDescription(brandDescription) ??
    buildFallbackDescription(name, productsCount);
  const title = `Fortguns - ${name}`;

  return {
    title,
    description,
    keywords: name,
    openGraph: {
      title,
      description,
      siteName: SITE_NAME,
      locale: 'pl_PL',
      type: 'website',
      images: [OG_FALLBACK_IMAGE],
    },
  };
};
