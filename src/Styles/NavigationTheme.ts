import {DarkTheme, DefaultTheme} from '@react-navigation/native';
import {adaptNavigationTheme} from 'react-native-paper';

import {twitarrTheme, twitarrThemeDark} from '#src/Styles/Theme';

/**
 * React Navigation's themes, colored from the app's own. Its background shows behind screens during transitions, so it
 * must match the app's. Without the material themes, Paper fills in its stock colors instead.
 *
 * https://callstack.github.io/react-native-paper/docs/guides/theming
 */
export const {LightTheme: navThemeLight, DarkTheme: navThemeDark} = adaptNavigationTheme({
  reactNavigationLight: DefaultTheme,
  reactNavigationDark: DarkTheme,
  materialLight: twitarrTheme,
  materialDark: twitarrThemeDark,
});
