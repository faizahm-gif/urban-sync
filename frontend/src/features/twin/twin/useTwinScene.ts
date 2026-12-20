import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api, NetworkError } from '../api/client';
import { SIMULATED_SCENE } from '../mock/simulatedScene';
import { actions } from '../state/store';
import { fetchServerScene } from './serverScene';

export type TwinStatus = 'loading' | 'server' | 'offline' | 'simulated';

/**
 * Shows only the simulated fixture, without contacting the server, when no twin server is
 * configured (`VITE_SERVER_URL` unset: the Express backend has no twin routes yet) or `?demo=1`.
 */
const forceSimulated = () =>
  !import.meta.env.VITE_SERVER_URL || new URLSearchParams(window.location.search).get('demo') === '1';

/**
 * Loads the twin's records from Serverpod and pushes them into the twin store.
 * If the server cannot be reached, it falls back to the labelled simulated fixture and
 * says so. It never presents simulated data as server data.
 */
export function useTwinScene(): { status: TwinStatus; error?: string; unreachable?: boolean; retry: () => void } {
  const simulatedOnly = forceSimulated();
  const query = useQuery({
    queryKey: ['twin-scene'],
    queryFn: () => fetchServerScene(api),
    enabled: !simulatedOnly,
    retry: 1,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (simulatedOnly) actions.setScene(SIMULATED_SCENE, 'simulated');
  }, [simulatedOnly]);

  useEffect(() => {
    if (query.data) actions.setScene(query.data.scene, 'server', query.data.unplaced);
  }, [query.data]);

  const failed = query.isError && !query.data;
  useEffect(() => {
    if (failed) actions.setScene(SIMULATED_SCENE, 'simulated');
  }, [failed]);

  if (simulatedOnly) return { status: 'simulated', retry: () => {} };
  if (query.data) return { status: 'server', retry: () => void query.refetch() };
  if (failed)
    return { status: 'offline', error: (query.error as Error).message, unreachable: query.error instanceof NetworkError, retry: () => void query.refetch() };
  return { status: 'loading', retry: () => void query.refetch() };
}
