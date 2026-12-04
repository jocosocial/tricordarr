import React, {type PropsWithChildren, type ReactElement} from 'react';
import ErrorBoundary from 'react-native-error-boundary';

import {CriticalErrorView} from '#src/Components/Views/Static/CriticalErrorView';
import {logBoundaryError} from '#src/Libraries/Logger/ErrorHandlers';

/**
 * Themed error boundary around the main app providers; shows CriticalErrorView on a render error.
 */
export const CriticalErrorProvider = (props: PropsWithChildren) => {
  return (
    <ErrorBoundary FallbackComponent={CriticalErrorView} onError={logBoundaryError}>
      {props.children as ReactElement}
    </ErrorBoundary>
  );
};
