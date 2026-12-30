import {HeaderBackButton, type HeaderBackButtonProps} from '@react-navigation/elements';
import type {StackHeaderProps} from '@react-navigation/stack';
import React, {type PropsWithChildren, useMemo} from 'react';
import {Platform, StyleSheet} from 'react-native';

import {DefaultHeaderBackButton} from '#src/Components/Buttons/HeaderButtons/DefaultHeaderBackButton';
import {AppStackHeader} from '#src/Components/Navigation/AppStackHeader';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {StyleContext} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {AppConstants} from '#src/Libraries/AppConstants';
import type {WidthClass} from '#src/Libraries/Layout/FormFactor';
import {getTabletPushOptions} from '#src/Libraries/Layout/Transitions';
import {isAndroid, isIOS} from '#src/Libraries/Platform/Detection';
import {capTextScale, createTextScale, type TextScale} from '#src/Libraries/TextScale';
import type {AppTheme} from '#src/Styles/Theme';

/**
 * Convert an `rgb(r, g, b)` color to `rgba(r, g, b, 0)` so a LinearGradient can fade to transparent without mixing
 * toward black. Other color formats are returned unchanged.
 */
export const rgbToTransparent = (color: string): string => {
  const match = color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  if (!match) {
    return color;
  }
  return `rgba(${match[1]}, ${match[2]}, ${match[3]}, 0)`;
};

export const styleDefaults = {
  marginSize: 20,
  iconSize: 25,
  // iconSizeSmall used to be 20 but I feel that most of the time I use that it's when it's in-line
  // with text so I'm making this be the same as the fontSize eblow.
  iconSizeSmall: 16,
  avatarSize: 36,
  avatarSizeSmall: 24, // 2/3rds.
  headerImageSize: 216,
  fontSize: 16, // This is copied from styles/Theme.
  // Arbitrary point at which things happen when scrolling a list.
  // Things such as displaying a back-to-top button.
  // 450 was originally roughly 8 messages @ 56 units per message.
  listScrollThreshold: 450,
  // Used for square crops in User Avatar and Photostream
  imageSquareCropDimension: 2048,
  overScrollHeight: 100, // marginSize * 5
  // Floor for a swipe action button's width. Roughly the height of a two-line list row (a typical
  // Seamail), so a short icon+word button is about square there and stays that width on taller rows.
  swipeableButtonMinWidth: 68,
  // Border marking the current thing, such as a ship map location or the event being compared in Overlapping Events.
  highlightBorderWidth: 2,
  // Responsive layout. See docs/architecture/interface/layout.md. These are caps applied on medium/expanded
  // width classes only; compact (phones) is never constrained.
  contentMaxWidth: 640, // reading column: text, forms, Today (single column)
  contentMaxWidthWide: 840, // card lists (schedule, LFG) and two-column layouts (Today split)
  contentMaxWidthDocument: 754, // long documents, such as the FAQ. The pane beside a list on an 11 inch iPad
  gridMinItemWidth: 180, // performers / photostream cells
  imageMaxWidth: 480, // post images, photostream in single column
  messageBubbleMaxWidthRatio: 0.8, // of the reading column
  cardCoverHeight: 195, // Paper's Card.Cover height. Kept on compact so phones are unchanged.
  cardCoverAspectRatio: 16 / 6, // replaces the fixed height on medium/expanded
};

export type StyleDefaults = typeof styleDefaults;

/** The text scale at Default with no device multiplier: every token equals its base size. */
const baseTextScale = createTextScale({appScale: null, deviceScale: 1});

/**
 * The style defaults for a text size. `fontSize` is a text token (compensated so it renders at the chosen size) and
 * `iconSizeSmall`, which sits inline with text, grows with the true scale. Everything else is unchanged by text size.
 */
export const createStyleDefaults = (textScale: TextScale = baseTextScale): StyleDefaults => ({
  ...styleDefaults,
  fontSize: textScale.toToken(styleDefaults.fontSize),
  iconSizeSmall: styleDefaults.iconSizeSmall * textScale.scale,
});

/** The header title font size before text scaling. */
const NAVIGATION_HEADER_TITLE_SIZE = Platform.select({ios: 17, android: 20, default: 20});

/**
 * Resolved responsive layout numbers for components that must compute (grid column counts,
 * map sizing) rather than just apply a style. Max widths are undefined on compact (no cap).
 */
export const createLayout = (widthClass: WidthClass) => {
  const constrained = widthClass !== 'compact';
  return {
    contentMaxWidth: constrained ? styleDefaults.contentMaxWidth : undefined,
    contentMaxWidthWide: constrained ? styleDefaults.contentMaxWidthWide : undefined,
    contentMaxWidthDocument: constrained ? styleDefaults.contentMaxWidthDocument : undefined,
    gridMinItemWidth: styleDefaults.gridMinItemWidth,
    imageMaxWidth: constrained ? styleDefaults.imageMaxWidth : undefined,
    messageBubbleMaxWidth: constrained
      ? styleDefaults.contentMaxWidth * styleDefaults.messageBubbleMaxWidthRatio
      : undefined,
  };
};

export type Layout = ReturnType<typeof createLayout>;

/**
 * The shared style objects for a theme, with the responsive entries (content column, bubble and image caps, card
 * cover) resolved for a width class.
 *
 * @param widthClass Responsive styles (content column, bubble and image caps) resolve against this.
 * @param textScale Font size tokens and inline emoji size resolve against this.
 */
export const createCommonStyles = (
  theme: AppTheme,
  widthClass: WidthClass = 'compact',
  textScale: TextScale = baseTextScale,
) => {
  const layout = createLayout(widthClass);
  const chromeTextScale = capTextScale(textScale);
  return StyleSheet.create({
    margin: {
      margin: styleDefaults.marginSize,
    },
    marginHorizontal: {
      marginHorizontal: styleDefaults.marginSize,
    },
    overscroll: {
      marginBottom: styleDefaults.overScrollHeight,
    },
    displayNone: {
      display: 'none',
    },
    displayFlex: {
      display: 'flex',
    },
    flex0: {
      flex: 0,
    },
    flex: {
      flex: 1,
    },
    flex2: {
      flex: 2,
    },
    // https://stackoverflow.com/questions/45503294/space-between-components-in-react-native-styling
    gap: {
      gap: styleDefaults.marginSize,
    },
    gapSmall: {
      gap: styleDefaults.marginSize / 2,
    },
    flexShrink: {
      flexShrink: 1,
    },
    flexRow: {
      flexDirection: 'row',
    },
    flexColumn: {
      flexDirection: 'column',
    },
    flexStart: {
      alignSelf: 'flex-start',
    },
    flexEnd: {
      alignSelf: 'flex-end',
    },
    flexWrap: {
      flexWrap: 'wrap',
    },
    marginTop: {
      marginTop: styleDefaults.marginSize,
    },
    marginBottom: {
      marginBottom: styleDefaults.marginSize,
    },
    marginNotTop: {
      marginLeft: styleDefaults.marginSize,
      marginRight: styleDefaults.marginSize,
      marginBottom: styleDefaults.marginSize,
    },
    marginLeft: {
      marginLeft: styleDefaults.marginSize,
    },
    marginRight: {
      marginRight: styleDefaults.marginSize,
    },
    marginRightBig: {
      marginRight: styleDefaults.marginSize * 1.5,
    },
    marginVertical: {
      marginVertical: styleDefaults.marginSize,
    },
    marginVerticalSmall: {
      marginVertical: styleDefaults.marginSize / 2,
    },
    marginHorizontalSmall: {
      marginHorizontal: styleDefaults.marginSize / 2,
    },
    marginLeftSmall: {
      marginLeft: styleDefaults.marginSize / 2,
    },
    marginRightSmall: {
      marginRight: styleDefaults.marginSize / 2,
    },
    booleanSettingRowView: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    justifyContentStart: {
      justifyContent: 'flex-start',
    },
    justifyContentEnd: {
      justifyContent: 'flex-end',
    },
    alignItemsCenter: {
      alignItems: 'center',
    },
    alignItemsStart: {
      alignItems: 'flex-start',
    },
    alignItemsEnd: {
      alignItems: 'flex-end',
    },
    paddingLeftSmall: {
      paddingLeft: styleDefaults.marginSize / 2,
    },
    paddingRightSmall: {
      paddingRight: styleDefaults.marginSize / 2,
    },
    paddingHorizontal: {
      paddingLeft: styleDefaults.marginSize,
      paddingRight: styleDefaults.marginSize,
      paddingHorizontal: styleDefaults.marginSize,
    },
    paddingHorizontalSmall: {
      paddingLeft: styleDefaults.marginSize / 2,
      paddingRight: styleDefaults.marginSize / 2,
      paddingHorizontal: styleDefaults.marginSize / 2,
    },
    paddingHorizontalTiny: {
      paddingLeft: styleDefaults.marginSize / 4,
      paddingRight: styleDefaults.marginSize / 4,
      paddingHorizontal: styleDefaults.marginSize / 4,
    },
    paddingHorizontalLarge: {
      paddingLeft: styleDefaults.marginSize * 2,
      paddingRight: styleDefaults.marginSize * 2,
      paddingHorizontal: styleDefaults.marginSize * 2,
    },
    paddingVertical: {
      paddingVertical: styleDefaults.marginSize,
    },
    paddingVerticalSmall: {
      paddingVertical: styleDefaults.marginSize / 2,
    },
    paddingVerticalTiny: {
      paddingVertical: styleDefaults.marginSize / 4,
    },
    paddingBottom: {
      paddingBottom: styleDefaults.marginSize,
    },
    paddingBottomSmall: {
      paddingBottom: styleDefaults.marginSize / 2,
    },
    paddingBottomZero: {
      paddingBottom: 0,
    },
    paddingTop: {
      paddingTop: styleDefaults.marginSize,
    },
    paddingTopSmall: {
      paddingTop: styleDefaults.marginSize / 2,
    },
    paddingSmall: {
      padding: styleDefaults.marginSize / 2,
    },
    verticalContainer: {
      flexDirection: 'column',
      justifyContent: 'flex-start',
    },
    marginTopSmall: {
      marginTop: styleDefaults.marginSize / 2,
    },
    marginBottomSmall: {
      marginBottom: styleDefaults.marginSize / 2,
    },
    marginBottomMedium: {
      marginBottom: styleDefaults.marginSize * 1.5,
    },
    marginBottomZero: {
      marginBottom: 0,
    },
    bold: {
      fontWeight: 'bold',
    },
    underline: {
      textDecorationLine: 'underline',
    },
    marginZero: {
      // margin: 0 not good enough.
      marginVertical: 0,
      marginHorizontal: 0,
    },
    marginTopZero: {
      marginTop: 0,
    },
    paddingHorizontalZero: {
      paddingHorizontal: 0,
    },
    paddingVerticalZero: {
      paddingVertical: 0,
    },
    paddingLeftZero: {
      paddingLeft: 0,
    },
    paddingRightZero: {
      paddingRight: 0,
    },
    spacerWidth: {
      width: styleDefaults.avatarSizeSmall * 2 + styleDefaults.marginSize,
    },
    justifyCenter: {
      justifyContent: 'center',
    },
    justifySpaceBetween: {
      justifyContent: 'space-between',
    },
    justifySpaceEvenly: {
      justifyContent: 'space-evenly',
    },
    fullWidth: {
      width: '100%',
    },
    headerImage: {
      width: styleDefaults.headerImageSize,
      height: styleDefaults.headerImageSize,
    },
    backgroundTransparent: {
      backgroundColor: 'transparent',
    },
    // Stack header title: transparent so it takes the header's color, at the chrome text size.
    headerTitle: {
      backgroundColor: 'transparent',
      fontSize: chromeTextScale.toToken(NAVIGATION_HEADER_TITLE_SIZE),
    },
    positionAbsolute: {
      position: 'absolute',
    },
    navigationHeaderTitle: {
      fontSize: chromeTextScale.toToken(NAVIGATION_HEADER_TITLE_SIZE),
      lineHeight: undefined,
      fontFamily: 'sans-serif-medium',
    },
    italics: {
      fontStyle: 'italic',
    },
    borderBottomZero: {
      borderBottomWidth: 0,
    },
    emoji: {
      width: 20 * textScale.scale,
      height: 20 * textScale.scale,
    },
    textCenter: {
      textAlign: 'center',
    },
    flexGrow: {
      flexGrow: 1,
    },
    heightFull: {
      height: '100%',
    },
    cardBannerWidth: {
      minWidth: styleDefaults.marginSize * 2,
      width: styleDefaults.marginSize * 2,
    },
    fontSizeDefault: {
      fontSize: textScale.toToken(styleDefaults.fontSize),
    },
    fontSizeLabel: {
      fontSize: textScale.toToken(styleDefaults.fontSize * 0.75),
    },
    // React Native's own Text (no Paper variant) draws at 14 unless given a size.
    fontSizeNative: {
      fontSize: textScale.toToken(14),
    },
    // Paper's HelperText is hardcoded to 12 and ignores the theme's fonts.
    fontSizeHelper: {
      fontSize: textScale.toToken(12),
    },
    fontFamilyNormal: {
      fontFamily: 'sans-serif',
    },
    monospace: {
      fontFamily: isIOS ? 'Menlo' : 'monospace',
    },
    overflowHidden: {
      overflow: 'hidden',
    },
    linkText: {
      textDecorationLine: 'underline',
    },
    contentPostForm: {
      minHeight: styleDefaults.marginSize * 4,
    },
    minHeightLarge: {
      minHeight: styleDefaults.marginSize * 2,
    },
    fabBase: {
      position: 'absolute',
      margin: 16,
      right: 0,
      bottom: 0,
    },
    disabled: {
      opacity: 0.5,
    },
    /**
     * Centered loading indicator container. Used for day switching and initial load states.
     */
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    roundedBorderLarge: {
      borderRadius: theme.roundness * 4,
      borderTopLeftRadius: theme.roundness * 4,
      borderTopRightRadius: theme.roundness * 4,
    },
    roundedBorder: {
      borderRadius: theme.roundness,
      borderTopLeftRadius: theme.roundness,
      borderTopRightRadius: theme.roundness,
    },
    roundedBorderCardLeft: {
      borderTopStartRadius: theme.roundness * 3,
      borderBottomStartRadius: theme.roundness * 3,
    },
    roundedBorderCard: {
      borderRadius: theme.roundness * 3,
    },
    primaryContainer: {
      backgroundColor: theme.colors.primaryContainer,
      // Disabling this from MessageView because it's not playing
      // nice with the UserBylineTag privilege distinction. Since unifying all
      // colors to higher contrast it shouldn't be a problem.
      // color: theme.colors.onPrimaryContainer,
    },
    secondaryContainer: {
      backgroundColor: theme.colors.secondaryContainer,
      // Disabling this from MessageView because it's not playing
      // nice with the UserBylineTag privilege distinction. Since unifying all
      // colors to higher contrast it shouldn't be a problem.
      // color: theme.colors.onSecondaryContainer,
    },
    onSecondaryContainer: {
      color: theme.colors.onSecondaryContainer,
    },
    primary: {
      backgroundColor: theme.colors.primary,
      color: theme.colors.onPrimary,
    },
    twitarrPositive: {
      backgroundColor: theme.colors.twitarrPositiveButton,
    },
    twitarrNeutral: {
      backgroundColor: theme.colors.twitarrNeutralButton,
    },
    twitarrNegative: {
      backgroundColor: theme.colors.twitarrNegativeButton,
    },
    twitarrGrey: {
      backgroundColor: theme.colors.twitarrGrey,
    },
    twitarrBanner: {
      backgroundColor: theme.colors.twitarrYellow,
    },
    background: {
      backgroundColor: theme.colors.background,
    },
    backgroundVideo: {
      flex: 1,
    },
    onBackground: {
      color: theme.colors.onBackground,
    },
    tertiaryContainer: {
      backgroundColor: theme.colors.tertiaryContainer,
      // color: theme.colors.onTertiaryContainer,
    },
    onTertiaryContainer: {
      color: theme.colors.onTertiaryContainer,
    },
    noteContainer: {
      backgroundColor: theme.colors.twitarrYellow,
    },
    onNoteContainer: {
      color: theme.colors.onTwitarrYellow,
    },
    onTwitarrBanner: {
      color: theme.colors.onTwitarrYellow,
    },
    badgeWarning: {
      backgroundColor: theme.colors.twitarrYellow,
      color: theme.colors.onTwitarrYellow,
    },
    errorContainer: {
      backgroundColor: theme.colors.errorContainer,
      color: theme.colors.onErrorContainer,
    },
    onTwitarrButton: {
      color: theme.colors.onTwitarrPositiveButton,
    },
    borderBottom: {
      borderBottomColor: theme.colors.onBackground,
      borderBottomWidth: 1,
    },
    error: {
      backgroundColor: theme.colors.error,
    },
    onError: {
      color: theme.colors.onError,
    },
    surfaceVariant: {
      // I don't like the contrast with the current onSurfaceVariant.
      color: theme.colors.onBackground,
      backgroundColor: theme.colors.surfaceVariant,
    },
    onSurfaceVariant: {
      color: theme.colors.onSurfaceVariant,
    },
    onImageViewer: {
      color: theme.colors.onImageViewer,
    },
    imageViewerBackgroundAlpha: {
      backgroundColor: theme.colors.constantAlphaBlack,
    },
    chipContainer: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
      flexWrap: 'wrap',
      paddingTop: styleDefaults.marginSize / 2,
    },
    chip: {
      marginRight: styleDefaults.marginSize / 2,
      marginBottom: styleDefaults.marginSize / 2,
    },
    hyperlinkTag: {
      // This was originally meant to be a Discord-style rounded "pill" background, but
      // borderRadius (and padding) do not apply to a Text nested inside another Text on
      // either platform, on old or new architecture, and there's no ETA on a fix:
      // https://github.com/facebook/react-native/issues/45925
      // https://github.com/facebook/react-native/issues/54826
      // So instead this is just a colored, bold, icon-prefixed inline flair with no
      // background/border-radius/padding to work around the bug.
      textDecorationLine: 'none', // cancel the inherited underline from linkStyle
    },
    onHyperlinkTag: {
      color: theme.colors.primary,
    },
    imageViewerBackground: {
      backgroundColor: theme.colors.constantBlack,
      color: theme.colors.constantWhite,
    },
    onMenu: {
      backgroundColor: theme.colors.elevation.level2,
    },
    headerLeftWrapper: {
      // This is close enough on Android. Haven't seen anything on iOS yet.
      marginRight: isAndroid ? 16 : 15,
      marginLeft: isAndroid ? 14 : 5,
    },
    relativeTimeMinWidth: {
      minWidth: styleDefaults.marginSize * 3,
    },
    // A Paper IconButton grown to the minimum touch target without growing its icon. Paper sizes the button to the
    // icon plus padding (40 for a 24 icon) and its own hitSlop is clipped by the button's overflow, so the square
    // itself has to grow. The radius is restated because Paper derives the default from the smaller size.
    iconButtonMinTouchTarget: {
      width: AppConstants.minTouchTarget,
      height: AppConstants.minTouchTarget,
      borderRadius: AppConstants.minTouchTarget / 2,
    },
    textAlignRight: {
      textAlign: 'right',
    },
    // Responsive layout. maxWidth is undefined on compact so phones are unchanged.
    contentColumn: {
      flex: 1,
      width: '100%',
      maxWidth: layout.contentMaxWidth,
      alignSelf: 'center',
    },
    contentColumnWide: {
      flex: 1,
      width: '100%',
      maxWidth: layout.contentMaxWidthWide,
      alignSelf: 'center',
    },
    contentColumnDocument: {
      flex: 1,
      width: '100%',
      maxWidth: layout.contentMaxWidthDocument,
      alignSelf: 'center',
    },
    // The cap for a scroll view's contentContainerStyle and for ContentColumnView: no flex, which would shrink a
    // scroll view's content to the viewport and make a pinned sibling take half the screen.
    scrollContentColumn: {
      width: '100%',
      maxWidth: layout.contentMaxWidth,
      alignSelf: 'center',
    },
    scrollContentColumnWide: {
      width: '100%',
      maxWidth: layout.contentMaxWidthWide,
      alignSelf: 'center',
    },
    scrollContentColumnDocument: {
      width: '100%',
      maxWidth: layout.contentMaxWidthDocument,
      alignSelf: 'center',
    },
    contentColumnFull: {
      flex: 1,
      width: '100%',
    },
    messageBubble: {
      maxWidth: layout.messageBubbleMaxWidth,
    },
    postImage: {
      maxWidth: layout.imageMaxWidth,
    },
    // height is explicitly undefined off-compact so it overrides Paper's fixed Card.Cover height.
    cardCover:
      widthClass === 'compact'
        ? {width: '100%', height: styleDefaults.cardCoverHeight}
        : {width: '100%', height: undefined, aspectRatio: styleDefaults.cardCoverAspectRatio},
  });
};

export type CommonStyles = ReturnType<typeof createCommonStyles>;

/**
 * Android default headerLeft: our back button when there is somewhere to go back to.
 */
const renderAndroidBackButton = ({canGoBack}: {canGoBack?: boolean}) =>
  canGoBack ? <DefaultHeaderBackButton /> : null;

const iosBackButtonStyle = StyleSheet.create({button: {cursor: 'auto'}}).button;

/**
 * iOS default headerLeft: the stock back button without its iPad pointer hover effect. While that effect fades, iOS keeps
 * a view of its own beside the button, and React Native's debug builds crash when going back removes the button.
 */
const renderIosBackButton = ({canGoBack, ...props}: HeaderBackButtonProps & {canGoBack?: boolean}) =>
  canGoBack ? <HeaderBackButton {...props} style={iosBackButtonStyle} /> : null;

const renderHeader = (props: StackHeaderProps) => <AppStackHeader {...props} />;

/**
 * Publishes the app's styles: commonStyles and layout resolved for the theme and window width class, and the stack
 * screenOptions, which follow the navigation chrome.
 */
export const StyleProvider = ({children}: PropsWithChildren) => {
  const {theme} = useAppTheme();
  const {widthClass} = useFormFactor();
  const navChrome = useNavChrome();

  const textScale = useTextScale();

  const commonStyles = useMemo(() => createCommonStyles(theme, widthClass, textScale), [theme, widthClass, textScale]);
  const textStyleDefaults = useMemo(() => createStyleDefaults(textScale), [textScale]);
  const layout = useMemo(() => createLayout(widthClass), [widthClass]);

  // On the rail chrome the stack headers and the rail share one surface color (an L-shaped chrome around the content),
  // with a single hairline under the header that lines up with the one under the rail's own header. The default header
  // shadow or elevation is dropped so the hairline is the only separator.
  const railHeaderStyle = useMemo(
    () =>
      StyleSheet.create({
        header: {
          backgroundColor: theme.colors.navigationChrome,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.outlineVariant,
        },
      }).header,
    [theme.colors.navigationChrome, theme.colors.outlineVariant],
  );

  const screenOptions = useMemo(
    () => ({
      header: renderHeader,
      // What the stack picks by itself without a custom header. With one, iOS would slide the header with its screen.
      headerMode: isIOS ? ('float' as const) : ('screen' as const),
      // headerStyle seems to only accept backgroundColor.
      // https://reactnavigation.org/docs/elements/#headerstyle
      headerStyle: navChrome === 'rail' ? railHeaderStyle : commonStyles.background,
      ...(navChrome === 'rail' ? {headerShadowVisible: false} : {}),
      ...getTabletPushOptions(navChrome),
      // Transparent so the title takes whatever color the header is (the rail chrome tints it).
      headerTitleStyle: commonStyles.headerTitle,
      headerTintColor: theme.colors.onBackground,
      // Inset the header button containers from the screen edges. This is the only edge spacing in the header: header
      // buttons are padded out to the minimum touch target with the icon centered, so the icon sits this plus
      // HEADER_TOUCH_INSET from the edge.
      headerLeftContainerStyle: {
        paddingLeft: styleDefaults.marginSize / 2,
      },
      headerRightContainerStyle: {
        paddingRight: styleDefaults.marginSize / 2,
      },
      // This is needed to prevent iOS from crowding the header.
      // Got the idea from https://github.com/react-navigation/react-navigation/issues/11337
      // https://reactnavigation.org/docs/header-buttons/
      headerBackTitle: 'Back',
      // The stock Android back button has hardcoded margins that leave the icon off-center in its press
      // area (react-navigation #7161, #11116). Use the drawer's back button so the title stays aligned with
      // drawer screens. Screens that set headerLeft still override this.
      headerLeft: isAndroid ? renderAndroidBackButton : renderIosBackButton,
    }),
    [commonStyles, theme.colors.onBackground, navChrome, railHeaderStyle],
  );

  const contextValue = useMemo(
    () => ({commonStyles, styleDefaults: textStyleDefaults, rgbToTransparent, screenOptions, layout}),
    [commonStyles, textStyleDefaults, screenOptions, layout],
  );

  return <StyleContext.Provider value={contextValue}>{children}</StyleContext.Provider>;
};
