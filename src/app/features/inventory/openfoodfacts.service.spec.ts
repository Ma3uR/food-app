import { TestBed } from '@angular/core/testing';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OpenFoodFactsService } from './openfoodfacts.service';

describe('OpenFoodFactsService', () => {
  let service: OpenFoodFactsService;
  const fetchMock = vi.fn();

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OpenFoodFactsService);
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns name + image_url + found:true for a known barcode', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: 1,
        product: {
          product_name: 'Tomato Paste',
          image_front_small_url: 'https://example.com/img.png',
          brands: 'Cirio, Heinz',
        },
      }),
    });
    const lookup = await service.lookup('5901234123457');
    expect(lookup).toEqual({
      barcode: '5901234123457',
      found: true,
      name: 'Tomato Paste',
      image_url: 'https://example.com/img.png',
      brand: 'Cirio',
    });
  });

  it('returns found:true with brand-as-name when product has image but no name fields', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: 1,
        product: {
          image_front_small_url: 'https://example.com/img.png',
          brands: 'Cirio, Heinz',
        },
      }),
    });
    const lookup = await service.lookup('5901234123457');
    expect(lookup).toEqual({
      barcode: '5901234123457',
      found: true,
      name: 'Cirio',
      image_url: 'https://example.com/img.png',
      brand: 'Cirio',
    });
  });

  it('falls back to product_name_en when product_name is empty', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: 1,
        product: { product_name: '   ', product_name_en: 'Greek Yogurt' },
      }),
    });
    const lookup = await service.lookup('5901234123457');
    expect(lookup.found).toBe(true);
    expect(lookup.name).toBe('Greek Yogurt');
  });

  it('falls back to generic_name when product_name (and en variant) are missing', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: 1,
        product: { generic_name: 'plain yogurt' },
      }),
    });
    const lookup = await service.lookup('5901234123457');
    expect(lookup.found).toBe(true);
    expect(lookup.name).toBe('plain yogurt');
  });

  it('returns found:true with name=undefined when every name field is blank and brands is empty', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: 1,
        product: {
          product_name: '',
          generic_name: '   ',
          brands: '',
          image_url: 'https://example.com/img.png',
        },
      }),
    });
    const lookup = await service.lookup('5901234123457');
    expect(lookup).toEqual({
      barcode: '5901234123457',
      found: true,
      name: undefined,
      image_url: 'https://example.com/img.png',
      brand: undefined,
    });
  });

  it('returns found:false when status=0', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: 0 }),
    });
    const lookup = await service.lookup('0000000000000');
    expect(lookup).toEqual({ barcode: '0000000000000', found: false });
  });

  it('returns found:false when fetch errors out', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network'));
    const lookup = await service.lookup('5901234123457');
    expect(lookup).toEqual({ barcode: '5901234123457', found: false });
  });

  it('returns found:false when the response is not ok', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    const lookup = await service.lookup('5901234123457');
    expect(lookup).toEqual({ barcode: '5901234123457', found: false });
  });

  it('returns found:false for malformed barcodes without calling fetch', async () => {
    const lookup = await service.lookup('not-numeric');
    expect(lookup).toEqual({ barcode: 'not-numeric', found: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
