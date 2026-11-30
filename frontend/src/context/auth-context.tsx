import {
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { storage } from '@/lib/storage';
import type { AuthUser, UserRole } from '@/types';

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload extends LoginPayload {
  name: string;
  role: UserRole;
  password_confirmation: string;
}

interface RegistrationError extends Error {
  errors?: Record<string, string[]>;
}

class AuthRequestError extends Error {
  constructor(message: string, public readonly status: number, public readonly errors?: Record<string, string[]>) {
    super(message);
  }
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const AUTH_KEY = 'bonyan-auth-user';
let csrfToken: string | null = null;

const isAuthUser = (value: unknown): value is AuthUser => {
  if (!value || typeof value !== 'object') return false;
  const user = value as Partial<AuthUser>;
  return typeof user.id === 'string'
    && typeof user.name === 'string'
    && typeof user.email === 'string'
    && ['admin', 'office', 'engineer', 'client'].includes(String(user.role));
};

const readJson = async <T,>(response: Response): Promise<T> => {
  const contentType = response.headers.get('content-type') ?? '';
  const body = await response.text();
  let data: (T & { errors?: Record<string, string[]>; message?: string }) | null = null;
  if (contentType.includes('application/json') && body) {
    try {
      data = JSON.parse(body) as T & { errors?: Record<string, string[]>; message?: string };
    } catch {
      throw new AuthRequestError('Something went wrong. Please try again.', response.status);
    }
  }

  if (!response.ok) {
    const isLoginRequest = response.url.includes('/api/login');
    const message = response.status === 401 || (response.status === 422 && isLoginRequest)
      ? 'Incorrect email or password.'
      : response.status === 419
        ? 'Your session expired. Please try again.'
      : response.status === 429
        ? 'Too many attempts. Please try again later.'
        : response.status >= 500
          ? 'Something went wrong. Please try again.'
          : response.status === 422
            ? 'Please review the highlighted information and try again.'
            : 'Something went wrong. Please try again.';
    throw new AuthRequestError(message, response.status, data?.errors);
  }
  if (!contentType.includes('application/json')) throw new AuthRequestError('Something went wrong. Please try again.', response.status);

  return data as T;
};

const csrfHeaders = async () => {
  if (!csrfToken) {
    const response = await fetch('/api/csrf-token', { credentials: 'include', headers: { Accept: 'application/json' } });
    const data = await readJson<{ token: string }>(response);
    csrfToken = data.token;
  }

  return { 'X-CSRF-TOKEN': csrfToken };
};

const fetchCurrentUser = async (): Promise<AuthUser | null> => {
  const response = await fetch('/api/me', { credentials: 'include', headers: { Accept: 'application/json' } });
  if (response.status === 401) return null;
  const data = await readJson<{ user?: unknown }>(response);
  if (!isAuthUser(data.user)) throw new Error('The authenticated user response is invalid.');
  return data.user;
};

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authEpoch = useRef(0);

  useEffect(() => {
    const epoch = authEpoch.current;
    fetchCurrentUser()
      .then((authenticatedUser) => {
        if (authEpoch.current !== epoch) return;
        setUser(authenticatedUser);
        if (authenticatedUser) storage.set(AUTH_KEY, authenticatedUser); else storage.remove(AUTH_KEY);
      })
      .catch(() => { if (authEpoch.current === epoch) { setUser(null); storage.remove(AUTH_KEY); } })
      .finally(() => { if (authEpoch.current === epoch) setIsLoading(false); });
  }, []);

  const currentUserId = user?.id;
  useEffect(() => {
    if (!currentUserId) return;
    const refreshMembership = () => {
      const epoch = authEpoch.current;
      void fetchCurrentUser().then((next) => {
        if (epoch !== authEpoch.current) return;
        setUser(next);
        if (next) storage.set(AUTH_KEY, next); else storage.remove(AUTH_KEY);
      }).catch(() => { /* Keep the current view on transient network errors. */ });
    };
    window.addEventListener('focus', refreshMembership);
    return () => window.removeEventListener('focus', refreshMembership);
  }, [currentUserId]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      refreshUser: async () => { const next = await fetchCurrentUser(); setUser(next); if (next) storage.set(AUTH_KEY, next); else storage.remove(AUTH_KEY); return next; },
      login: async ({ email, password }) => {
        try {
          const csrf = await csrfHeaders();
          const response = await fetch('/api/login', {
            method: 'POST',
            credentials: 'include',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              ...csrf,
            },
            body: JSON.stringify({ email, password }),
          });
          const data = await readJson<{
            message?: string;
            user?: AuthUser;
          }>(response);

          if (!data?.user) throw new Error('Unable to sign in. Please check your credentials and try again.');
          authEpoch.current += 1;
          const nextUser = await fetchCurrentUser();
          if (!nextUser) throw new Error('Unable to restore the authenticated session.');
          // Laravel regenerates the session ID on login, which also changes the CSRF token.
          csrfToken = null;
          setUser(nextUser);
          storage.set(AUTH_KEY, nextUser);
          setIsLoading(false);
          return nextUser;
        } catch (error) {
          if (error instanceof AuthRequestError) throw error;
          if (error instanceof TypeError) throw new Error('Unable to connect to the server.');
          if (error instanceof Error) throw error;
          throw new Error('Something went wrong. Please try again.');
        }
      },
      register: async ({ name, email, password, password_confirmation, role }) => {
        const csrf = await csrfHeaders();
        const response = await fetch('/api/register', {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...csrf,
          },
          body: JSON.stringify({ name, email, password, password_confirmation, role }),
        });

        const data = await readJson<{
          message?: string;
          errors?: Record<string, string[]>;
          user?: AuthUser;
        }>(response);

        if (!data?.user) {
          const error = new Error(data?.message ?? 'Unable to create your account. Please try again.') as RegistrationError;
          error.errors = data?.errors;
          throw error;
        }

        // The registration response only confirms the created account. Fetch the
        // canonical session user so routing (especially engineer_workspace) is
        // always based on backend-authoritative data.
        authEpoch.current += 1;
        const nextUser = await fetchCurrentUser();
        if (!nextUser) throw new Error('Unable to restore the authenticated session.');
        csrfToken = null;
        setUser(nextUser);
        storage.set(AUTH_KEY, nextUser);
        setIsLoading(false);
        return nextUser;
      },
      logout: async () => {
        try {
          const csrf = await csrfHeaders();
          await readJson(await fetch('/api/logout', { method: 'POST', credentials: 'include', headers: { Accept: 'application/json', ...csrf } }));
        } finally {
        authEpoch.current += 1;
        csrfToken = null;
        setUser(null);
        storage.remove(AUTH_KEY);
        }
      },
    }),
    [isLoading, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
};
