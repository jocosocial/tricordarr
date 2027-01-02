import {createContext, useContext} from 'react';

import {createTextScale, type TextScale} from '#src/Libraries/TextScale';

export const TextScaleContext = createContext<TextScale>(createTextScale({appScale: null, deviceScale: 1}));

/** The app's text size helpers: how to turn a base font size into a token, and a token into a rendered size. */
export const useTextScale = () => useContext(TextScaleContext);

/** The scale text actually renders at: the chosen one, or the device's at Default. */
export const useRenderedTextScale = () => {
  const {scale, followsDevice, deviceScale} = useTextScale();
  return followsDevice ? deviceScale : scale;
};
