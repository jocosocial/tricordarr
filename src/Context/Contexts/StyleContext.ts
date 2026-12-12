import type {StackNavigationOptions} from '@react-navigation/stack';
import {createContext, useContext} from 'react';

import type {CommonStyles, Layout, StyleDefaults} from '#src/Context/Providers/StyleProvider';

interface StyleContextType {
  commonStyles: CommonStyles;
  styleDefaults: StyleDefaults;
  /** `rgb(r, g, b)` to the same color at zero alpha, as the far end of a fade-out LinearGradient. */
  rgbToTransparent: (color: string) => string;
  screenOptions: StackNavigationOptions;
  layout: Layout;
}

export const StyleContext = createContext<StyleContextType>({} as StyleContextType);

export const useStyles = () => useContext(StyleContext);
