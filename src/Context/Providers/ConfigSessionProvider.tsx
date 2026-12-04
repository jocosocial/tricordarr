import React, {type PropsWithChildren} from 'react';

import {ConfigProvider} from '#src/Context/Providers/ConfigProvider';
import {SessionProvider} from '#src/Context/Providers/SessionProvider';

/**
 * Bundles the device-wide settings and the session state. The order matters: nothing in
 * SessionProvider reads settings today, but anything below needs both.
 */
export const ConfigSessionProvider = ({children}: PropsWithChildren) => {
  return (
    <ConfigProvider>
      <SessionProvider>{children}</SessionProvider>
    </ConfigProvider>
  );
};
