import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

export const ME_KEY = ['me'];
export function useMe(opts: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: ME_KEY, queryFn: api.me, ...opts });
}
