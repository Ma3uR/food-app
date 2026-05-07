import { TestBed } from '@angular/core/testing';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type {
  AuthError,
  AuthResponse,
  Session,
  Subscription,
} from '@supabase/supabase-js';
import { AuthService } from './auth.service';
import { Supabase } from '../supabase/supabase.client';

interface AuthStub {
  signUp: ReturnType<typeof vi.fn>;
  signInWithPassword: ReturnType<typeof vi.fn>;
  signInWithOAuth: ReturnType<typeof vi.fn>;
  signOut: ReturnType<typeof vi.fn>;
  getSession: ReturnType<typeof vi.fn>;
  onAuthStateChange: ReturnType<typeof vi.fn>;
}

function makeAuthStub(): AuthStub {
  const subscription: Subscription = {
    id: 'stub-sub',
    callback: () => undefined,
    unsubscribe: () => undefined,
  };
  return {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
    getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription } }),
  };
}

function passwordError(message: string): AuthError {
  return {
    name: 'AuthApiError',
    message,
    status: 400,
    code: 'invalid_credentials',
    __isAuthError: true,
  } as unknown as AuthError;
}

describe('AuthService', () => {
  let authStub: AuthStub;

  beforeEach(() => {
    authStub = makeAuthStub();
    TestBed.configureTestingModule({
      providers: [{ provide: Supabase, useValue: { client: { auth: authStub } } }],
    });
  });

  it('subscribes to auth state changes on construction', () => {
    TestBed.inject(AuthService);
    expect(authStub.onAuthStateChange).toHaveBeenCalledTimes(1);
  });

  it('hydrates the session from getSession on startup', async () => {
    const session = { user: { id: 'u1' } } as unknown as Session;
    authStub.getSession.mockResolvedValueOnce({
      data: { session },
      error: null,
    });
    const service = TestBed.inject(AuthService);
    await Promise.resolve();
    await Promise.resolve();
    expect(service.currentUser()?.id).toBe('u1');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('returns ok=false with the error message when signInWithPassword fails', async () => {
    authStub.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: passwordError('Invalid login credentials'),
    } satisfies AuthResponse);
    const service = TestBed.inject(AuthService);
    const result = await service.signInWithPassword('x@test.local', 'wrong');
    expect(result.ok).toBe(false);
    expect(result.error).toBe('Invalid login credentials');
  });

  it('returns ok=true on successful signUp', async () => {
    authStub.signUp.mockResolvedValueOnce({
      data: { user: { id: 'new' }, session: null },
      error: null,
    });
    const service = TestBed.inject(AuthService);
    const result = await service.signUp('a@b.test', 'password');
    expect(result.ok).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it('updates currentUser when onAuthStateChange fires', () => {
    const service = TestBed.inject(AuthService);
    expect(service.currentUser()).toBeNull();

    const callback = authStub.onAuthStateChange.mock.calls[0][0] as (
      event: string,
      session: Session | null,
    ) => void;
    callback('SIGNED_IN', { user: { id: 'callback-user' } } as unknown as Session);

    expect(service.currentUser()?.id).toBe('callback-user');
    expect(service.isAuthenticated()).toBe(true);
  });
});
