import {type PropsWithChildren, useMemo} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {TextScaleContext} from '#src/Context/Contexts/TextScaleContext';
import {useDeviceFontScale} from '#src/Hooks/Layout/useDeviceFontScale';
import {createTextScale, resolveTextScale} from '#src/Libraries/TextScale';

/**
 * Publishes the app's text size: the chosen scale from the config combined with the device's text size multiplier.
 * Everything that scales text (the theme's fonts, the style tokens) reads it through `useTextScale()`.
 */
export const TextScaleProvider = ({children}: PropsWithChildren) => {
  const {appConfig} = useConfig();
  const deviceScale = useDeviceFontScale();
  const appScale = resolveTextScale(appConfig.accessibility.textScale);
  const value = useMemo(() => createTextScale({appScale, deviceScale}), [appScale, deviceScale]);
  return <TextScaleContext.Provider value={value}>{children}</TextScaleContext.Provider>;
};
