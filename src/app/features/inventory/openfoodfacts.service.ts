import { Injectable } from '@angular/core';

export interface OpenFoodFactsLookup {
  barcode: string;
  name?: string;
  image_url?: string;
  brand?: string;
}

interface OpenFoodFactsProduct {
  product_name?: string;
  generic_name?: string;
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
      return { barcode };
    }
    try {
      const response = await fetch(`${ENDPOINT}/${barcode}.json`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return { barcode };
      const body = (await response.json()) as OpenFoodFactsResponse;
      if (body.status !== 1 || !body.product) return { barcode };
      const product = body.product;
      return {
        barcode,
        name: product.product_name ?? product.generic_name ?? undefined,
        image_url: product.image_front_small_url ?? product.image_url ?? undefined,
        brand: product.brands?.split(',')[0]?.trim() ?? undefined,
      };
    } catch {
      return { barcode };
    }
  }
}
