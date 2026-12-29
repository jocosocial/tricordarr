// Generated from #063953 at
// https://callstack.github.io/react-native-paper/docs/guides/theming#creating-dynamic-theme-colors
// with a couple of added values from the Swiftarr UI.
import {Appearance} from 'react-native';
import {configureFonts, DefaultTheme} from 'react-native-paper';

/**
 * This may need some additional love and care. I don't enjoy that we are
 * using the "default" for everything, but I also don't want to go override a bajillion
 * different properties because React-Native-Paper stock styling bothers me.
 * https://callstack.github.io/react-native-paper/docs/guides/fonts/#variable-fonts
 */
const fontConfig = {
  default: {
    fontSize: 16,
    fontFamily: 'FontFamily',
    fontWeight: undefined,
    letterSpacing: 0,
    lineHeight: 20,
  },
};

/**
 * Colors that carry meaning of their own, from Swiftarr's site and jococruise.com. They must be the same in every
 * theme, so a theme never overrides them.
 */
const fixedColors = {
  twitarrNeutralButton: 'rgb(13, 110, 253)',
  twitarrPositiveButton: 'rgb(25, 135, 84)',
  twitarrNegativeButton: 'rgb(220, 53, 69)',
  twitarrPrimary: 'rgb(6, 57, 83)',
  jocoGreen: 'rgb(73, 205, 140)',
  jocoBlue: 'rgb(28, 110, 255)',
  jocoPurple: 'rgb(112, 60, 190)',
  jocoRed: 'rgb(233, 74, 92)',
  twitarrYellow: 'rgb(255, 208, 77)',
  twitarrGrey: 'rgb(95, 108, 109)',
  twitarrOrange: 'rgb(204, 61, 0)',
  onTwitarrPositiveButton: 'rgb(255, 255, 255)',
  onTwitarrNeutralButton: 'rgb(255, 255, 255)',
  onTwitarrNegativeButton: 'rgb(255, 255, 255)',
  onTwitarrYellow: 'rgb(0, 0, 0)',
  onImageViewer: 'rgb(255, 255, 255)',
  constantBlack: 'rgb(0, 0, 0)',
  constantWhite: 'rgb(255, 255, 255)',
  constantAlphaBlack: 'rgba(0, 0, 0, 0.5)',
};

/**
 * Type for the app theme. Used for better IDE support.
 */
export type AppTheme = typeof twitarrTheme;

export const twitarrTheme = {
  ...DefaultTheme,
  fonts: configureFonts({config: fontConfig}),
  colors: {
    primary: 'rgb(0, 101, 145)',
    onPrimary: 'rgb(255, 255, 255)',
    primaryContainer: 'rgb(201, 230, 255)',
    onPrimaryContainer: 'rgb(0, 30, 47)',
    secondary: 'rgb(79, 96, 110)',
    onSecondary: 'rgb(255, 255, 255)',
    secondaryContainer: 'rgb(211, 229, 245)',
    onSecondaryContainer: 'rgb(12, 29, 41)',
    tertiary: 'rgb(100, 89, 124)',
    onTertiary: 'rgb(255, 255, 255)',
    tertiaryContainer: 'rgb(234, 221, 255)',
    onTertiaryContainer: 'rgb(31, 22, 53)',
    error: 'rgb(186, 26, 26)',
    onError: 'rgb(255, 255, 255)',
    errorContainer: 'rgb(255, 218, 214)',
    // onErrorContainer: 'rgb(65, 0, 2)',
    onErrorContainer: 'rgb(0, 0, 0)',
    background: 'rgb(252, 252, 255)',
    onBackground: 'rgb(25, 28, 30)',
    shadowOnBackground: {
      shadow: 'rgba(252, 252, 255, 1)',
      transparent: 'rgba(252, 252, 255, 0)',
    },
    surface: 'rgb(252, 252, 255)',
    onSurface: 'rgb(25, 28, 30)',
    surfaceVariant: 'rgb(221, 227, 234)',
    onSurfaceVariant: 'rgb(65, 71, 77)',
    outline: 'rgb(113, 120, 126)',
    outlineVariant: 'rgb(193, 199, 206)',
    shadow: 'rgb(0, 0, 0)',
    scrim: 'rgb(0, 0, 0)',
    inverseSurface: 'rgb(46, 49, 51)',
    inverseOnSurface: 'rgb(240, 240, 243)',
    inversePrimary: 'rgb(137, 206, 255)',
    elevation: {
      level0: 'transparent',
      level1: 'rgb(239, 244, 250)',
      level2: 'rgb(232, 240, 246)',
      level3: 'rgb(224, 235, 243)',
      level4: 'rgb(222, 234, 242)',
      level5: 'rgb(217, 231, 240)',
    },
    // The tablet's rail and stack headers, which read as one surface around the content.
    navigationChrome: 'rgb(232, 240, 246)',
    surfaceDisabled: 'rgba(25, 28, 30, 0.12)',
    onSurfaceDisabled: 'rgba(25, 28, 30, 0.38)',
    backdrop: 'rgba(43, 49, 55, 0.7)', // Alpha from 0.4
    ...fixedColors,
    // Lifted from the Site UI's Bootstrap .alert-warning colors.
    warningBannerBackground: 'rgb(255, 243, 205)',
    onWarningBannerBackground: 'rgb(102, 77, 3)',
  },
};

/**
 * Black background for OLED screens, with neutral gray surfaces and blue kept as the accent.
 *
 * The grays are tones of the seed color's neutral palette, picked by hand. Don't take them from the Paper generator: it
 * derives elevation from the surface color, and on black the result can't be told apart from the background. `outline`
 * is also the background of LFG cards, so white text has to read on it.
 */
export const twitarrThemeDark = {
  ...DefaultTheme,
  // DefaultTheme is Paper's light theme. Paper's dark one isn't used because its adaptive mode tints surfaces itself.
  dark: true,
  fonts: configureFonts({config: fontConfig}),
  colors: {
    primary: 'rgb(137, 206, 255)',
    onPrimary: 'rgb(0, 52, 77)',
    primaryContainer: 'rgb(0, 76, 110)',
    // onPrimaryContainer: 'rgb(201, 230, 255)',
    onPrimaryContainer: 'rgb(255, 255, 255)',
    secondary: 'rgb(183, 201, 217)',
    onSecondary: 'rgb(33, 50, 63)',
    secondaryContainer: 'rgb(46, 49, 51)',
    // onSecondaryContainer: 'rgb(211, 229, 245)',
    onSecondaryContainer: 'rgb(255, 255, 255)',
    tertiary: 'rgb(206, 192, 232)',
    onTertiary: 'rgb(53, 43, 75)',
    tertiaryContainer: 'rgb(62, 52, 84)',
    onTertiaryContainer: 'rgb(234, 221, 255)',
    error: 'rgb(255, 180, 171)',
    onError: 'rgb(105, 0, 5)',
    errorContainer: 'rgb(147, 0, 10)',
    // onErrorContainer: 'rgb(255, 180, 171)',
    onErrorContainer: 'rgb(255, 255, 255)',
    background: 'rgb(0, 0, 0)',
    // onBackground: 'rgb(226, 226, 229)',
    onBackground: 'rgb(255, 255, 255)',
    shadowOnBackground: {
      shadow: 'rgba(0, 0, 0, 1)',
      transparent: 'rgba(0, 0, 0, 0)',
    },
    surface: 'rgb(0, 0, 0)',
    // onSurface: 'rgb(226, 226, 229)',
    onSurface: 'rgb(255, 255, 255)',
    surfaceVariant: 'rgb(40, 42, 44)',
    // onSurfaceVariant: 'rgb(193, 199, 206)',
    onSurfaceVariant: 'rgb(255, 255, 255)',
    outline: 'rgb(113, 120, 126)',
    outlineVariant: 'rgb(51, 53, 55)',
    shadow: 'rgb(0, 0, 0)',
    scrim: 'rgb(0, 0, 0)',
    inverseSurface: 'rgb(226, 226, 229)',
    inverseOnSurface: 'rgb(46, 49, 51)',
    inversePrimary: 'rgb(0, 101, 145)',
    elevation: {
      level0: 'transparent',
      level1: 'rgb(17, 20, 22)',
      level2: 'rgb(22, 24, 26)',
      level3: 'rgb(30, 32, 34)',
      level4: 'rgb(34, 36, 38)',
      level5: 'rgb(40, 42, 44)',
    },
    // The same as the background, so only the hairlines separate the rail and headers from the content.
    navigationChrome: 'rgb(0, 0, 0)',
    surfaceDisabled: 'rgba(226, 226, 229, 0.12)',
    onSurfaceDisabled: 'rgba(226, 226, 229, 0.38)',
    backdrop: 'rgba(25, 28, 30, 0.7)', // Alpha from 0.4
    ...fixedColors,
    // Lifted from the Site UI's Bootstrap .alert-warning colors.
    warningBannerBackground: 'rgb(51, 39, 1)',
    onWarningBannerBackground: 'rgb(255, 218, 106)',
  },
};

/**
 * Gets the current theme based on the device color scheme.
 * This is intended to be called outside of the React context since Native provides
 * a hook for that.
 * @returns The current theme based on the device color scheme.
 */
export const getTheme = () => {
  if (Appearance.getColorScheme() === 'dark') {
    return twitarrThemeDark;
  }
  return twitarrTheme;
};
