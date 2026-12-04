import React, {type PropsWithChildren} from 'react';

import {CommunitySupportFilterProvider} from '#src/Context/Providers/CommunitySupportFilterProvider';
import {ForumFilterProvider} from '#src/Context/Providers/ForumFilterProvider';
import {LfgFilterProvider} from '#src/Context/Providers/LfgFilterProvider';
import {QuartermasterFilterProvider} from '#src/Context/Providers/QuartermasterFilterProvider';
import {ScheduleFilterProvider} from '#src/Context/Providers/ScheduleFilterProvider';
import {SeamailFilterProvider} from '#src/Context/Providers/SeamailFilterProvider';

/**
 * Central FilterProvider that nests all feature-specific filter providers.
 * This is the single location for all filter-related providers in the app.
 * To add a new filter provider, simply nest it here.
 */
export const FilterProvider = ({children}: PropsWithChildren) => {
  return (
    <LfgFilterProvider>
      <ScheduleFilterProvider>
        <ForumFilterProvider>
          <SeamailFilterProvider>
            <QuartermasterFilterProvider>
              <CommunitySupportFilterProvider>{children}</CommunitySupportFilterProvider>
            </QuartermasterFilterProvider>
          </SeamailFilterProvider>
        </ForumFilterProvider>
      </ScheduleFilterProvider>
    </LfgFilterProvider>
  );
};
