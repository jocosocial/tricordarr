import {useCallback, useState} from 'react';
import {v4 as uuidv4} from 'uuid';

import {createIdempotencyKeyTracker} from '#src/Libraries/Network/IdempotencyKey';

/**
 * Holds one idempotency key for the lifetime of the calling component. `keyFor` returns the same key while the
 * same content fingerprint is re-sent, so a retry after a lost response is recognized by the server; `clear`
 * forgets it so the next send gets a new key.
 */
export const useIdempotencyKey = () => {
  const [tracker] = useState(() => createIdempotencyKeyTracker(uuidv4));
  const keyFor = useCallback((fingerprint: string) => tracker.keyFor(fingerprint), [tracker]);
  const clear = useCallback(() => tracker.clear(), [tracker]);
  return {keyFor, clear};
};
