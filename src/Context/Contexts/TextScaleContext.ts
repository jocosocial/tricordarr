import {createContext, useContext} from 'react';

import {createTextScale, type TextScale} from '#src/Libraries/TextScale';

export const TextScaleContext = createContext<TextScale>(createTextScale({appScale: null, deviceScale: 1}));

/** The app's text size helpers: how to turn a base font size into a token, and a token into a rendered size. */
export const useTextScale = () => useContext(TextScaleContext);
