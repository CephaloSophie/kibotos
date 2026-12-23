import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../account/AuthProvider.jsx';
import { categoriesApi } from './categoriesApi.js';

/** Catégories publiées, avec ce que le collectionneur en suit. */
export const useCategories = (enabled = true) =>
  useQuery({ queryKey: ['categories'], queryFn: () => categoriesApi.list(), staleTime: 60_000, enabled });

/** La catégorie active, telle qu'affichée (nom, icône, couleur), ou null pour « toutes ». */
export function useActiveCategory() {
  const { user } = useAuth();
  const { data } = useCategories(!!user);
  const id = user?.activeCategoryId ? String(user.activeCategoryId) : null;
  const list = data?.data ?? [];
  return {
    id,
    category: id ? list.find((c) => String(c._id) === id) ?? null : null,
    followed: list.filter((c) => c.followed),
    all: list,
  };
}
