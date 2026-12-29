import type {Selectable} from '#src/Types/Selectable';

/**
 * Whether a finished bulk action should end selection mode. A failure keeps the selection for a retry, and a selection
 * changed since the action started is no longer the one acted on.
 */
export const shouldDeselectAfterAction = (
  enabled: boolean,
  results: PromiseSettledResult<unknown>[],
  actedOn: Selectable[],
  selected: Selectable[],
): boolean => enabled && actedOn === selected && results.every(result => result.status === 'fulfilled');
