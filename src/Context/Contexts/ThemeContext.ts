import {DefaultTheme as NavigationDefaultTheme} from '@react-navigation/native';
import {createContext, useContext} from 'react';

import {type AppTheme, twitarrTheme} from '#src/Styles/Theme';

interface ThemeContextType {
  isDarkMode: boolean;
  theme: AppTheme;
  /** `theme` with font sizes capped for chrome (tab labels, headers, rail). The same object when no cap applies. */
  chromeTheme: AppTheme;
  navTheme: ReactNavigation.Theme;
}

export const ThemeContext = createContext<ThemeContextType>({
  isDarkMode: false,
  theme: twitarrTheme,
  chromeTheme: twitarrTheme,
  navTheme: NavigationDefaultTheme,
});

export const useAppTheme = () => useContext(ThemeContext);
