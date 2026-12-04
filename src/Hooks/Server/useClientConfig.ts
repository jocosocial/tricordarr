import {compareVersions} from 'compare-versions';
import {useMemo} from 'react';

import {useClientConfigQuery} from '#src/Queries/Client/ClientQueries';
import type {SwiftarrClientConfig} from '#src/Structs/ControllerStructs';

const isComparableVersion = (value: unknown): value is string => {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }

  try {
    compareVersions(value, value);
    return true;
  } catch {
    return false;
  }
};

/**
 * The client config, or undefined when its latest version can't be compared against ours. The
 * query's schema has already checked the document's shape.
 */
const usableClientConfig = (config?: SwiftarrClientConfig): SwiftarrClientConfig | undefined => {
  return config && isComparableVersion(config.spec.latestVersion) ? config : undefined;
};

export const useClientConfig = (options = {}) => {
  const query = useClientConfigQuery(options);
  const data = useMemo(() => usableClientConfig(query.data), [query.data]);

  return {
    ...query,
    data,
  };
};
