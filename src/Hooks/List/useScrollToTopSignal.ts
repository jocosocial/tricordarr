import {useRoute} from '@react-navigation/native';
import {useEffect, useState} from 'react';

import {isScrollToTopRequestFor, subscribeScrollToTop} from '#src/Libraries/ScrollToTop';

/**
 * The scroll-to-top signal of the screen this is called in: undefined until something asks this screen to scroll to
 * the top (`requestScrollToTop` with its route name, or `requestScrollToTopOfRoute` with its key), then the time of
 * the latest request. Pass it to the list, which scrolls in an effect keyed on it. Requests are matched against this
 * screen's own route, so the same list component can sit on several screens.
 */
export const useScrollToTopSignal = (): number | undefined => {
  const route = useRoute();
  const [signal, setSignal] = useState<number | undefined>(undefined);

  useEffect(
    () =>
      subscribeScrollToTop(request => {
        if (isScrollToTopRequestFor(request, route)) {
          setSignal(Date.now());
        }
      }),
    [route],
  );

  return signal;
};
