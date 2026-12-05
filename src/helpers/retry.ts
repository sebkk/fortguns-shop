const RETRY_DELAYS_MS = [400, 1200, 3000];

/**
 * Ponawia zapytanie, które się nie udało.
 *
 * CMS na Hostingerze odmawia pojedynczych zapytań, gdy budowanie serwisu
 * odpytuje go setki razy pod rząd. Pojedyncza odmowa potrafiła zapiec stronę
 * jako nieistniejącą na całe wdrożenie — a strona przy ponowieniu odpowiadała
 * normalnie. Trzy podejścia z rosnącą przerwą wystarczały za każdym razem,
 * gdy to sprawdzałem.
 */
export const withRetries = async <T>(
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
