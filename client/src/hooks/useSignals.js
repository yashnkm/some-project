import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { signalsApi } from '../api/signals';

const SIGNALS_KEY = ['signals'];

// Auto-refreshing list. refetchInterval drives the required 15s dashboard
// refresh; refetchIntervalInBackground keeps it live even when the tab blurs.
export function useSignals() {
  return useQuery({
    queryKey: SIGNALS_KEY,
    queryFn: signalsApi.list,
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });
}

// Create mutation. On success it invalidates the list so the new signal shows
// immediately without waiting for the next 15s tick.
export function useCreateSignal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signalsApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SIGNALS_KEY }),
  });
}

export function useDeleteSignal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: signalsApi.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SIGNALS_KEY }),
  });
}
