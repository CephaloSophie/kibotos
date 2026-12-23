import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setActiveCategory, UNAUTHORIZED_EVENT } from '../../shared/api/client.js';
import { authApi } from './authApi.js';

/**
 * Session et catégorie active.
 *
 * Le compte connecté est lu une fois (`/auth/me`) ; une réponse 401, où
 * qu'elle arrive, ramène à l'écran de connexion. La catégorie active part avec
 * chaque requête : en changer recharge toutes les vues.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState({ status: 'loading', user: null });

  const apply = useCallback((user) => {
    setActiveCategory(user?.activeCategoryId ?? null);
    setState({ status: user ? 'authed' : 'anon', user: user ?? null });
  }, []);

  useEffect(() => {
    let alive = true;
    authApi.me()
      .then((res) => { if (alive) apply(res.user); })
      .catch(() => { if (alive) apply(null); });
    return () => { alive = false; };
  }, [apply]);

  useEffect(() => {
    const onUnauthorized = () => {
      setActiveCategory(null);
      setState((s) => (s.status === 'authed' ? { status: 'anon', user: null, expired: true } : s));
      queryClient.clear();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [queryClient]);

  const login = useCallback(async (body) => {
    const res = await authApi.login(body);
    queryClient.clear();
    apply(res.user);
    return res.user;
  }, [apply, queryClient]);

  const register = useCallback(async (body) => {
    const res = await authApi.register(body);
    queryClient.clear();
    apply(res.user);
    return res.user;
  }, [apply, queryClient]);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } finally {
      queryClient.clear();
      apply(null);
    }
  }, [apply, queryClient]);

  /** Met à jour le profil ; si la catégorie active change, toutes les vues se rechargent. */
  const update = useCallback(async (body) => {
    const before = state.user?.activeCategoryId ?? null;
    const res = await authApi.update(body);
    apply(res.user);
    if (String(res.user.activeCategoryId ?? '') !== String(before ?? '')) {
      await queryClient.resetQueries();
    } else {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    }
    return res.user;
  }, [apply, queryClient, state.user]);

  const value = useMemo(() => ({
    ...state,
    login,
    register,
    logout,
    update,
    can: (permission) => !!state.user?.permissions?.includes(permission),
    switchCategory: (id) => update({ activeCategoryId: id ?? 'all' }),
  }), [state, login, register, logout, update]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth hors de AuthProvider');
  return ctx;
}
