import { unstable_cache } from 'next/cache';

import { AxiosResponse } from 'axios';

import customAPI from '@/api/custom';
import { CMS_DATA_REVALIDATE } from '@/constants/cache';
import { createStableCacheKey } from '@/helpers/cache';
import { IBrand, IGetBrandsParams, IGroupedBrands } from '@/types/brands';

const groupBrandsByFirstLetter = (brands: IBrand[]): IGroupedBrands[] => {
  const grouped = brands.reduce(
    (acc, brand) => {
      const firstLetter = brand.name.charAt(0).toUpperCase();

      if (!acc[firstLetter]) {
        acc[firstLetter] = [];
      }

      acc[firstLetter].push(brand);
      return acc;
    },
    {} as Record<string, IBrand[]>,
  );

  return Object.keys(grouped)
    .sort()
    .map((letter) => ({
      letter,
      brands: grouped[letter].sort((a, b) => a.name.localeCompare(b.name)),
    }));
};

const RETRY_DELAYS_MS = [400, 1200, 3000];

/**
 * CMS na Hostingerze odmawia pojedynczych zapytań, gdy budowanie serwisu
 * odpytuje go setki razy. Trzy podejścia z rosnącą przerwą wystarczały za
 * każdym razem, gdy to sprawdzałem.
 */
const withRetries = async <T>(
  run: () => Promise<T>,
  name: string,
): Promise<T> => {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      lastError = error;

      const delay = RETRY_DELAYS_MS[attempt];

      if (delay === undefined) break;

      console.error(`${name}: podejście ${attempt + 1} nieudane, ponawiam`);

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};

export const fetchBrands = async ({
  params = {},
}: {
  params?: IGetBrandsParams;
} = {}): Promise<{
  brands: IBrand[];
  groupedBrands: IGroupedBrands[];
  totalPages: number;
  totalBrands: number;
}> => {
  let brands: IBrand[] = [];

  const { data: firstPageData, headers } = await withRetries(
    () => customAPI.getBrands(params),
    'fetchBrands',
  );

  const totalBrands = parseInt(headers['x-wp-total'] || '0', 10);
  const totalPages = parseInt(headers['x-wp-totalpages'] || '0', 10);

  if (totalPages > 1) {
    brands = [...firstPageData];

    const remainingPages = Array.from(
      { length: totalPages - 1 },
      (_, i) => i + 2,
    );

    const remainingPagesData = await Promise.all(
      remainingPages.map((page) =>
        withRetries(
          () => customAPI.getBrands({ ...params, page }),
          `fetchBrands strona ${page}`,
        ),
      ),
    );

    remainingPagesData.forEach((response: AxiosResponse<IBrand[]>) => {
      brands = [...brands, ...response.data];
    });
  } else {
    brands = firstPageData;
  }

  const groupedBrands = groupBrandsByFirstLetter(brands);

  return {
    brands,
    groupedBrands,
    totalPages,
    totalBrands,
  };
};

const cachedFetchBrandsRequest = unstable_cache(
  async (paramsCacheKey: string) =>
    fetchBrands({
      params: JSON.parse(paramsCacheKey) as IGetBrandsParams,
    }),
  // Przyrostek unieważnia wpisy sprzed poprawki: Data Cache Vercela przeżywa
  // wdrożenia, a klucz nie zależy od kodu, więc zapisana pusta lista marek
  // siedziałaby tam dalej mimo naprawy.
  ['brands-list-v2'],
  {
    revalidate: CMS_DATA_REVALIDATE,
    tags: ['brands'],
  },
);

export const cachedFetchBrands = async ({
  params = {},
}: {
  params?: IGetBrandsParams;
} = {}) => {
  try {
    return await cachedFetchBrandsRequest(createStableCacheKey(params));
  } catch (error) {
    // Wcześniej pustą listę oddawał sam fetchBrands — i unstable_cache zapisywał
    // ją na pół godziny, a Data Cache Vercela przeżywa wdrożenia. Jedna odmowa
    // CMS-a zostawiała /marki bez ani jednej marki: strona wyglądała na
    // kompletną, wracała z kodem 200 i nie prowadziła już do żadnej z 89 stron
    // marek. Błąd musi wylecieć z funkcji opakowanej pamięcią, żeby nic się nie
    // zapisało; dopiero tutaj zamieniamy go na pustą odpowiedź, więc następne
    // wejście próbuje od nowa.
    console.error('Nie udało się pobrać marek:', error);

    return {
      brands: [] as IBrand[],
      groupedBrands: [] as IGroupedBrands[],
      totalPages: 0,
      totalBrands: 0,
    };
  }
};
