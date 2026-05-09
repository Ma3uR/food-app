import { Injectable } from '@angular/core';

export interface OpenFoodFactsLookup {
  /** Original barcode the lookup was called with. Always populated. */
  barcode: string;
  /**
   * True when OpenFoodFacts returned a known product (status === 1 and a
   * non-null product object). Independent of whether the product carries
   * a usable `name` — some entries have an image but no `product_name`.
   */
  found: boolean;
  name?: string;
  image_url?: string;
  brand?: string;
}

interface OpenFoodFactsProduct {
  product_name?: string;
  product_name_en?: string;
  generic_name?: string;
  generic_name_en?: string;
  image_front_small_url?: string;
  image_url?: string;
  brands?: string;
}

interface OpenFoodFactsResponse {
  status?: number;
  product?: OpenFoodFactsProduct;
}

const ENDPOINT = 'https://world.openfoodfacts.org/api/v2/product';

@Injectable({ providedIn: 'root' })
export class OpenFoodFactsService {
  async lookup(barcode: string): Promise<OpenFoodFactsLookup> {
    if (!/^\d{6,14}$/.test(barcode)) {
      return { barcode, found: false };
    }
    try {
      const response = await fetch(`${ENDPOINT}/${barcode}.json`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return { barcode, found: false };
      const body = (await response.json()) as OpenFoodFactsResponse;
      if (body.status !== 1 || !body.product) {
        return { barcode, found: false };
      }
      const product = body.product;
      const brand = product.brands?.split(',')[0]?.trim() || undefined;
      return {
        barcode,
        found: true,
        name: resolveName(product, brand),
        image_url:
          firstNonBlank(product.image_front_small_url, product.image_url) ??
          undefined,
        brand,
      };
    } catch {
      return { barcode, found: false };
    }
  }
}

function resolveName(
  product: OpenFoodFactsProduct,
  brand: string | undefined,
): string | undefined {
  return firstNonBlank(
    product.product_name,
    product.product_name_en,
    product.generic_name,
    product.generic_name_en,
    brand,
  );
}

function firstNonBlank(...values: (string | undefined)[]): string | undefined {
  for (const v of values) {
    if (typeof v === 'string') {
      const trimmed = v.trim();
      if (trimmed.length > 0) return trimmed;
    }
  }
  return undefined;
}
