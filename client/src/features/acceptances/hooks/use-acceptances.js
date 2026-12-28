
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchAcceptableTasks, fetchAcceptance, fetchAcceptances } from '../api/acceptance-api';

export function useAcceptances(projectId, portal, params, enabled = true) {
  return useQuery({
    queryKey: ['acceptances', projectId, portal, 'list', params],
    queryFn: () => fetchAcceptances(projectId, portal, params),
    enabled: Boolean(projectId) && enabled,
  });
}

export function useAcceptance(projectId, id, portal) {
  return useQuery({
    queryKey: ['acceptances', projectId, portal, 'detail', id],
    queryFn: () => fetchAcceptance(projectId, id, portal),
    enabled: Boolean(projectId && id),
  });
}

export function useAcceptableTasks(projectId, params, enabled) {
  return useQuery({
    queryKey: ['acceptances', projectId, false, 'tasks', params],
    queryFn: () => fetchAcceptableTasks(projectId, params),
    refetchOnMount: 'always',
    enabled,
  });
}

export function useAcceptanceMutation(projectId, mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['acceptances', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['payments', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['warranty', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['portal', 'projects', projectId] }),
      ]);
    },
    onError: (error) => {
      if (error.response?.status === 409) queryClient.invalidateQueries({ queryKey: ['acceptances', projectId] });
    },
  });
}
