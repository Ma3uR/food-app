import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { InventoryService, FridgeItem } from './inventory.service';
import { Supabase } from '../../core/supabase/supabase.client';
import { AuthService } from '../../core/auth/auth.service';

const USER_ID = 'user-1';

function makeItem(over: Partial<FridgeItem> = {}): FridgeItem {
  return {
    id: 'i-' + Math.random(),
    user_id: USER_ID,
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

interface QueryStub {
  select: ReturnType<typeof vi.fn>;
  eq: ReturnType<typeof vi.fn>;
  upsert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  single: ReturnType<typeof vi.fn>;
}

function makeSupabaseStub(rows: FridgeItem[]) {
  const query: QueryStub = {
    select: vi.fn(() => query),
    eq: vi.fn(() => Promise.resolve({ data: rows, error: null })),
    upsert: vi.fn(() => query),
    update: vi.fn(() => query),
    delete: vi.fn(() => Promise.resolve({ data: null, error: null })),
    single: vi.fn(),
  };
  // delete is also chainable for `.eq('id', x)` so wrap accordingly:
  const deleteChain = {
    eq: vi.fn(() => Promise.resolve({ data: null, error: null })),
  };
  query.delete = vi.fn(() => deleteChain) as unknown as typeof query.delete;
  return {
    client: {
      from: vi.fn(() => query),
      channel: vi.fn(() => ({
        on: vi.fn().mockReturnThis(),
        subscribe: vi.fn().mockReturnThis(),
      })),
      removeChannel: vi.fn(),
    },
    query,
    deleteChain,
  };
}

describe('InventoryService', () => {
  let stub: ReturnType<typeof makeSupabaseStub>;
  const auth = {
    currentUser: signal<{ id: string } | null>({ id: USER_ID }),
  };

  beforeEach(() => {
    stub = makeSupabaseStub([]);
    TestBed.configureTestingModule({
      providers: [
        { provide: Supabase, useValue: stub },
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  it('refresh loads rows for the current user', async () => {
    const rows = [
      makeItem({ id: 'a', name: 'apple' }),
      makeItem({ id: 'b', name: 'basil' }),
    ];
    stub = makeSupabaseStub(rows);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: Supabase, useValue: stub },
        { provide: AuthService, useValue: auth },
      ],
    });
    const service = TestBed.inject(InventoryService);
    await service.refresh();
    expect(service.items().length).toBe(2);
    expect(stub.client.from).toHaveBeenCalledWith('fridge_items');
  });

  it('sorts by expiration ascending, nulls last, then by created_at desc', async () => {
    const rows = [
      makeItem({
        id: 'no-exp',
        name: 'no-exp',
        expires_at: null,
        created_at: '2026-05-07T00:00:00Z',
      }),
      makeItem({
        id: 'far',
        name: 'far',
        expires_at: '2026-05-20',
        created_at: '2026-05-06T00:00:00Z',
      }),
      makeItem({
        id: 'soon',
        name: 'soon',
        expires_at: '2026-05-09',
        created_at: '2026-05-05T00:00:00Z',
      }),
      makeItem({
        id: 'no-exp-newer',
        name: 'no-exp-newer',
        expires_at: null,
        created_at: '2026-05-08T00:00:00Z',
      }),
    ];
    stub = makeSupabaseStub(rows);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: Supabase, useValue: stub },
        { provide: AuthService, useValue: auth },
      ],
    });
    const service = TestBed.inject(InventoryService);
    await service.refresh();
    expect(service.items().map((i) => i.id)).toEqual([
      'soon',
      'far',
      'no-exp-newer',
      'no-exp',
    ]);
  });

  it('refresh clears items when user is signed out', async () => {
    const noUserAuth = { currentUser: signal<{ id: string } | null>(null) };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: Supabase, useValue: stub },
        { provide: AuthService, useValue: noUserAuth },
      ],
    });
    const service = TestBed.inject(InventoryService);
    await service.refresh();
    expect(service.items()).toEqual([]);
    expect(stub.client.from).not.toHaveBeenCalled();
  });

  it('exposes loading and error state', async () => {
    stub.query.eq = vi.fn(() =>
      Promise.resolve({ data: null, error: { message: 'db boom' } }),
    );
    const service = TestBed.inject(InventoryService);
    await service.refresh();
    expect(service.errored()).toBe(true);
    expect(service.error()).toBe('db boom');
  });
});
