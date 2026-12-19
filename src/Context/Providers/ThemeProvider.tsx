import {DefaultTheme} from '@react-navigation/native';
import {NavigationBar} from '@zoontek/react-native-navigation-bar';
import {type PropsWithChildren, useCallback, useMemo} from 'react';
import {StatusBar, useColorScheme} from 'react-native';
import {adaptNavigationTheme} from 'react-native-paper';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {ThemeContext} from '#src/Context/Contexts/ThemeContext';
import {CHROME_TEXT_SCALE_MAX, scaleFonts} from '#src/Libraries/TextScale';
import {twitarrTheme, twitarrThemeDark} from '#src/Styles/Theme';

// https://callstack.github.io/react-native-paper/docs/guides/theming
const {LightTheme: navLightTheme, DarkTheme: navDarkTheme} = adaptNavigationTheme({
  reactNavigationLight: DefaultTheme,
  reactNavigationDark: DefaultTheme,
});

/**
 * This provider is used to provide the theme to the app.
 *
 * Configures the theme based on the app config and the device color scheme.
 *
 * Intentionally does not expose light and dark themes separately. Use the one
 * theme property provided. Its font sizes are compensated for the app's text size setting (see TextScale).
 */
export const ThemeProvider = ({children}: PropsWithChildren) => {
  const colorScheme = useColorScheme();
  const {appConfig} = useConfig();
  const {scale, toToken, toChromeToken} = useTextScale();

  const isDarkMode = useCallback(() => {
    if (appConfig.accessibility.useSystemTheme) {
      return colorScheme === 'dark';
    }
    return appConfig.accessibility.darkMode;
  }, [appConfig.accessibility.darkMode, appConfig.accessibility.useSystemTheme, colorScheme]);

  const darkMode = isDarkMode();

  const baseTheme = darkMode ? twitarrThemeDark : twitarrTheme;

  const theme = useMemo(() => ({...baseTheme, fonts: scaleFonts(baseTheme.fonts, toToken)}), [baseTheme, toToken]);

  // Chrome stops growing at CHROME_TEXT_SCALE_MAX. Below that it is the same theme, so nothing re-renders differently.
  const chromeTheme = useMemo(
    () => (scale <= CHROME_TEXT_SCALE_MAX ? theme : {...baseTheme, fonts: scaleFonts(baseTheme.fonts, toChromeToken)}),
    [baseTheme, scale, theme, toChromeToken],
  );

  const navTheme = useMemo(() => {
    return darkMode ? navDarkTheme : navLightTheme;
  }, [darkMode]);

  const contextValue = useMemo(
    () => ({isDarkMode: darkMode, theme, chromeTheme, navTheme}),
    [darkMode, theme, chromeTheme, navTheme],
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <NavigationBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      {children}
    </ThemeContext.Provider>
  );
};
