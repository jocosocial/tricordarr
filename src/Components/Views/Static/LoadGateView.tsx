import React, {type ReactNode} from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useRefresh} from '#src/Hooks/List/useRefresh';

interface LoadGateViewProps<T> {
  /** What the screen loaded by ID. Undefined until it arrives. */
  data: T | undefined;
  /** The load error, if any. */
  error: unknown;
  /** Retries the load. */
  refetch: () => Promise<unknown>;
  /** Shown when the load failed and there is nothing to edit. */
  errorMessage: string;
  /** Renders the screen once the data has loaded. */
  children: (data: T) => ReactNode;
}

/**
 * Holds a screen that loads its subject by ID, so it can open from a link, until the data is available.
 * Shows a loading view meanwhile, and an error view with Retry when the load failed, for example for a link to
 * something the user can't see.
 */
export const LoadGateView = <T,>({data, error, refetch, errorMessage, children}: LoadGateViewProps<T>) => {
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});

  if (data !== undefined) {
    return <>{children(data)}</>;
  }

  if (error) {
    return <ErrorView message={errorMessage} refreshing={refreshing} onRefresh={onRefresh} onRetry={onRefresh} />;
  }

  return (
    <AppView>
      <LoadingView />
    </AppView>
  );
};
