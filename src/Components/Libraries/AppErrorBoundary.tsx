import React, {type PropsWithChildren, type ReactElement} from 'react';
import ErrorBoundary from 'react-native-error-boundary';

import {RootErrorFallback} from '#src/Components/Views/Static/RootErrorFallback';
import {logBoundaryError} from '#src/Libraries/Logger/ErrorHandlers';

/**
 * Outermost error boundary for the whole app. It covers the providers above CriticalErrorProvider,
 * which cannot render a themed fallback, so it shows the dependency-free RootErrorFallback.
 */
export const AppErrorBoundary = (props: PropsWithChildren) => {
  return (
    <ErrorBoundary FallbackComponent={RootErrorFallback} onError={logBoundaryError}>
      {props.children as ReactElement}
    </ErrorBoundary>
  );
};
