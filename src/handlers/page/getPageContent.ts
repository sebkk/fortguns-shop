import { unstable_cache } from 'next/cache';
import { notFound } from 'next/navigation';

import parseHTML from 'html-react-parser';

import pagesApi from '@/api/pages';
import { CMS_DATA_REVALIDATE } from '@/constants/cache';
import { DEFAULT_LOCALE, PATHNAMES } from '@/constants/locales';
import { NAVIGATION_ROUTE } from '@/constants/navigation';
import { fields } from '@/constants/pages';
import { buildLog } from '@/helpers/build/buildLog';
import { createStableCacheKey } from '@/helpers/cache';
import { toSectionsArray } from '@/helpers/flexibleContent';
import { withRetries } from '@/helpers/retry';
import { IGetPagesParams, IWordPressPageStandard } from '@/types/pages';
import { TFlexibleContentLayout } from '@/types/sections';

import { mapPageSectionsData } from './sectionsDataHandlers/mapPageSectionsData';

interface IGetPageContentResponse {
  pageTitle: string;
  sections: TFlexibleContentLayout[];
}

/**
 * Listing produktów i lista marek biorą treść z WooCommerce, a z CMS-a tylko
 * nagłówek i sekcje dodatkowe. Brak wpisu w CMS-ie nie czyni z nich stron
 * nieistniejących.
 */
const isProductsOrBrandsPage = (slug: string) =>
  PATHNAMES[NAVIGATION_ROUTE.PRODUCTS_LISTING][DEFAULT_LOCALE].includes(slug) ||
  PATHNAMES[NAVIGATION_ROUTE.BRANDS][DEFAULT_LOCALE].includes(slug);

const EMPTY_CONTENT: IGetPageContentResponse = {
  pageTitle: '',
  sections: [],
};

export const getPageContent = async (
  slug: string,
  params: IGetPagesParams = {},
): Promise<IGetPageContentResponse> => {
  buildLog({
    type: 'info',
    message: `START - ${slug}`,
    functionName: 'getPageContent',
  });

  try {
    const [page] =
      (await withRetries(
        () =>
          pagesApi.getPageBySlug<IWordPressPageStandard>(slug, {
            _fields: fields,
            status: 'publish',
            ...params,
          }),
        `getPageContent ${slug}`,
      )) || [];
    const { title, acf } = page || ({} as IWordPressPageStandard);

    if (!page && !isProductsOrBrandsPage(slug)) {
      return notFound();
    }

    const sections = await mapPageSectionsData(toSectionsArray(acf?.sections));

    buildLog({
      type: 'success',
      message: slug,
      functionName: 'getPageContent',
    });

    const pageTitle = title?.rendered
      ? (parseHTML(title?.rendered || '') as string)
      : '';

    return {
      pageTitle,
      sections,
    };
  } catch (error) {
    buildLog({
      type: 'error',
      message: slug,
      functionName: 'getPageContent',
      additionalLog: error,
    });

    // Tu trafia wyłącznie odmowa CMS-a — brak wpisu obsłużyliśmy wyżej.
    //
    // Wcześniej leciało stąd notFound i to był najgorszy możliwy wybór: przy
    // budowaniu całego serwisu Hostinger potrafi nie odpowiedzieć, a wtedy
    // istniejąca strona zapiekała się jako nieistniejąca na całe wdrożenie.
    // Tak zniknęły naraz /kontakt, /regulamin, polityka prywatności i
    // najczęstsze pytania — przy ponowieniu CMS odpowiadał normalnie.
    //
    // Lista marek i listing produktów mają treść z WooCommerce, więc radzą
    // sobie bez CMS-a. Reszta nie ma czym się zastąpić, a pusta strona
    // udająca poprawną jest gorsza niż nieudane wdrożenie: wdrożenie zostaje
    // przy ostatniej działającej wersji, zapieczony 404 zostaje w Google.
    if (isProductsOrBrandsPage(slug)) {
      return EMPTY_CONTENT;
    }

    throw error;
  }
};

const cachedGetPageContentRequest = unstable_cache(
  async (slug: string, paramsCacheKey: string) =>
    getPageContent(slug, JSON.parse(paramsCacheKey) as IGetPagesParams),
  ['page-content'],
  {
    revalidate: CMS_DATA_REVALIDATE,
    tags: ['pages'],
  },
);

export const cachedGetPageContent = async (
  slug: string,
  params: IGetPagesParams = {},
): Promise<IGetPageContentResponse> => {
  return await cachedGetPageContentRequest(slug, createStableCacheKey(params));
};
