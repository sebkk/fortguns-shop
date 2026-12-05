import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { Spacer } from '@/components/Spacer';
import { BRAND_LISTING_BREADCRUMBS } from '@/constants/breadcrumbs/brands';
import { NAVIGATION_ROUTE } from '@/constants/navigation';
import { Products } from '@/features/products/Products';
import { cachedFetchBrandBySlug } from '@/handlers/brands/fetchBrandBySlug';
import { buildBrandMetadata } from '@/helpers/metadata/brandMetadata';
import { withCanonical } from '@/helpers/metadata/canonical';
import { getCanonicalPath } from '@/helpers/metadata/canonical';
import { buildProductItemList } from '@/helpers/metadata/productItemList';

export const revalidate = 7200;
export const dynamic = 'force-static';

// // import { BRANDS_FIELDS_FOR_STATIC_PARAMS } from '@/constants/brands';
// import { DEFAULT_LOCALE } from '@/constants/locales';
// export const generateStaticParams = async () => {
//   const res = await brandsAPI.getBrands({
//     fields: BRANDS_FIELDS_FOR_STATIC_PARAMS.join(','),
//   });
//   return res.data.map((brand) => ({
//     locale: DEFAULT_LOCALE,
//     brandSlug: brand.slug,
//   }));
// };

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ brandSlug: string }>;
}) => {
  const { brandSlug } = await params;

  const { brand, totalProducts } = await cachedFetchBrandBySlug(brandSlug);

  const { name: brandName, description: brandDescription } = brand || {};

  const metadata = buildBrandMetadata(
    brandName,
    brandDescription,
    totalProducts,
  );

  return withCanonical(
    {
      ...metadata,
      // Marka bez towaru to strona z samym komunikatem „Brak produktów".
      // Zostaje dostępna — asortyment wraca, a adres bywa w historii i w
      // odnośnikach z zewnątrz — ale nie ma po co siedzieć w indeksie.
      // follow, żeby nawigacja i stopka dalej przekazywały ruch dalej.
      ...(totalProducts === 0 && { robots: { index: false, follow: true } }),
    },
    NAVIGATION_ROUTE.BRAND_LISTING,
    { brandSlug },
  );
};

const BrandListingPage = async ({
  params,
}: {
  params: Promise<{ brandSlug: string }>;
}) => {
  const { brandSlug } = await params;

  const { brand, products, totalPages, totalProducts } =
    await cachedFetchBrandBySlug(brandSlug);

  const {
    name: brandName,
    description: brandDescription,
    id: brandId,
  } = brand || {};

  return (
    <>
      <JsonLd scripts={buildProductItemList(products)} />
      <Spacer size='sm' />
      <Breadcrumbs
        items={BRAND_LISTING_BREADCRUMBS(brandName as string)}
        size='large'
      />
      <Products
        products={products}
        basePath={getCanonicalPath(NAVIGATION_ROUTE.BRAND_LISTING, {
          brandSlug,
        })}
        totalPages={totalPages}
        totalProducts={totalProducts}
        pageTitle={brandName}
        pageDescription={brandDescription}
        brandId={brandId}
      />
    </>
  );
};

export default BrandListingPage;
