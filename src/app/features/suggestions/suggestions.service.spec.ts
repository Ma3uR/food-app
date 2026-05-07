import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { SuggestionsService } from './suggestions.service';
import { Supabase } from '../../core/supabase/supabase.client';
import { InventoryService, FridgeItem } from '../inventory/inventory.service';

function makeItem(over: Partial<FridgeItem>): FridgeItem {
  return {
    id: over.id ?? 'i',
    user_id: 'u-1',
    name: 'tomato',
    barcode: null,
    image_url: null,
    quantity: 1,
    unit: null,
    expires_at: null,
    created_at: '2026-05-01T00:00:00Z',
    updated_at: '2026-05-01T00:00:00Z',
    ...over,
  };
}

describe('SuggestionsService', () => {
  const items = signal<FridgeItem[]>([]);
  const invokeMock = vi.fn();
  const refreshMock = vi.fn();

  const supabaseStub = {
    client: {
      functions: { invoke: invokeMock },
    },
  };

  const inventoryStub = {
    items,
    refresh: refreshMock,
  };

  beforeEach(() => {
    invokeMock.mockReset();
    refreshMock.mockReset();
    items.set([]);
    TestBed.configureTestingModule({
      providers: [
        { provide: Supabase, useValue: supabaseStub },
        { provide: InventoryService, useValue: inventoryStub },
      ],
    });
  });

  it('returns empty-inventory when fridge is empty', async () => {
    refreshMock.mockResolvedValueOnce(undefined);
    const service = TestBed.inject(SuggestionsService);
    await service.refresh();
    expect(service.value().kind).toBe('empty-inventory');
    expect(invokeMock).not.toHaveBeenCalled();
  });

  it('returns no-candidates when Spoonacular returns []', async () => {
    items.set([makeItem({ id: 'a', name: 'tomato' })]);
    invokeMock.mockResolvedValueOnce({
      data: { candidates: [], cached: false },
      error: null,
    });
    const service = TestBed.inject(SuggestionsService);
    await service.refresh();
    expect(service.value().kind).toBe('no-candidates');
    expect(invokeMock).toHaveBeenCalledTimes(1);
    expect(invokeMock).toHaveBeenCalledWith('recipes-by-ingredients', {
      body: { ingredients: ['tomato'] },
    });
  });

  it('calls personalize-recipes after candidates and surfaces ranked results', async () => {
    items.set([makeItem({ id: 'a', name: 'tomato' })]);
    invokeMock
      .mockResolvedValueOnce({
        data: {
          candidates: [{ id: 1, title: 'Pasta', usedIngredientCount: 1 }],
          cached: false,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: [
          { id: 1, title: 'Pasta', score: 0.9, reasoning: 'great fit' },
        ],
        error: null,
      });
    const service = TestBed.inject(SuggestionsService);
    await service.refresh();
    const value = service.value();
    expect(value.kind).toBe('ok');
    if (value.kind !== 'ok') return;
    expect(value.degraded).toBe(false);
    expect(value.ranked[0].title).toBe('Pasta');
    expect(invokeMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to Spoonacular order when personalize-recipes errors', async () => {
    items.set([makeItem({ id: 'a', name: 'tomato' })]);
    const candidates = [
      { id: 1, title: 'Pasta', usedIngredients: [], missedIngredients: [] },
    ];
    invokeMock
      .mockResolvedValueOnce({
        data: { candidates, cached: false },
        error: null,
      })
      .mockResolvedValueOnce({
        data: null,
        error: { message: 'AI unavailable' },
      });
    const service = TestBed.inject(SuggestionsService);
    await service.refresh();
    const value = service.value();
    expect(value.kind).toBe('ok');
    if (value.kind !== 'ok') return;
    expect(value.degraded).toBe(true);
    expect(value.ranked[0].score).toBeNull();
    expect(value.ranked[0].reasoning).toBe('AI ranking unavailable');
  });

  it('reports error when recipes-by-ingredients itself fails', async () => {
    items.set([makeItem({ id: 'a', name: 'tomato' })]);
    invokeMock.mockResolvedValueOnce({
      data: null,
      error: { message: 'recipe_provider_unavailable' },
    });
    const service = TestBed.inject(SuggestionsService);
    await service.refresh();
    const value = service.value();
    expect(value.kind).toBe('error');
    if (value.kind !== 'error') return;
    expect(value.message).toBe('recipe_provider_unavailable');
  });
});
