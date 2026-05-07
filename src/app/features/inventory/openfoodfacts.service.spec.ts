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

  it('returns name + image_url for a known barcode', async () => {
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
      name: 'Tomato Paste',
      image_url: 'https://example.com/img.png',
      brand: 'Cirio',
    });
  });

  it('returns barcode-only for an unknown barcode (status=0)', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: 0 }),
    });
    const lookup = await service.lookup('0000000000000');
    expect(lookup).toEqual({ barcode: '0000000000000' });
  });

  it('returns barcode-only when fetch errors out', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network'));
    const lookup = await service.lookup('5901234123457');
    expect(lookup).toEqual({ barcode: '5901234123457' });
  });

  it('returns barcode-only when the response is not ok', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    const lookup = await service.lookup('5901234123457');
    expect(lookup).toEqual({ barcode: '5901234123457' });
  });

  it('returns barcode-only for malformed barcodes without calling fetch', async () => {
    const lookup = await service.lookup('not-numeric');
    expect(lookup).toEqual({ barcode: 'not-numeric' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
