import React, {type PropsWithChildren, useMemo} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {Text} from 'react-native-paper';
import {SafeAreaInsetsContext, useSafeAreaInsets} from 'react-native-safe-area-context';

import {AppImage} from '#src/Components/Images/AppImage';
import {OobeStepsView} from '#src/Components/Views/OobeStepsView';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {OobeFrameContext} from '#src/Context/Contexts/OobeFrameContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {useSkipSetupTrigger} from '#src/Hooks/Onboarding/useSkipSetupTrigger';
import {getPaneWidth} from '#src/Libraries/Layout/LayoutPresets';
import {getOobeFrame, getOobeProgress, type OobeProgress, type OobeRoute} from '#src/Libraries/Onboarding/OobeSteps';
import {openPath} from '#src/Libraries/OpenPath';

// @ts-ignore
import tricordarr from '#assets/PlayStore/tricordarr.jpg';

const fixedStyles = StyleSheet.create({
  row: {flex: 1, flexDirection: 'row'},
  column: {flex: 1, flexDirection: 'column'},
  content: {flex: 1, minWidth: 0},
});

interface OobeFrameHeaderProps {
  layout: 'sidebar' | 'band';
  progress: OobeProgress;
  /** The sidebar's width. Unused by the band, which spans the window. */
  width: number;
}

/**
 * The app artwork, name and version, and the steps of the flow: down a sidebar, or across a band at the top. The
 * version carries the welcome screen's secret skip while the welcome step is on screen, because on a tablet the welcome
 * screen leaves its own version text to this.
 */
const OobeFrameHeader = ({layout, progress, width}: OobeFrameHeaderProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const {fromAsset} = useAppImage();
  const insets = useSafeAreaInsets();
  const {onPress: onVersionPress} = useSkipSetupTrigger(openPath);
  const isSidebar = layout === 'sidebar';
  const onWelcome = progress.steps[progress.currentIndex]?.key === 'welcome';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        frame: {
          backgroundColor: theme.colors.elevation.level2,
          ...(isSidebar
            ? {
                width,
                borderRightWidth: StyleSheet.hairlineWidth,
                borderRightColor: theme.colors.outlineVariant,
              }
            : {borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.outlineVariant}),
        },
        frameContent: {
          paddingTop: insets.top + styleDefaults.marginSize * (isSidebar ? 2 : 1.5),
          paddingBottom: (isSidebar ? insets.bottom : 0) + styleDefaults.marginSize * (isSidebar ? 2 : 1),
          paddingLeft: insets.left + styleDefaults.marginSize * 2,
          paddingRight: (isSidebar ? 0 : insets.right) + styleDefaults.marginSize * 2,
          gap: styleDefaults.marginSize * (isSidebar ? 1.5 : 1),
        },
        identity: isSidebar
          ? {gap: styleDefaults.marginSize / 2}
          : {...commonStyles.flexRow, ...commonStyles.alignItemsCenter, gap: styleDefaults.marginSize},
        artwork: isSidebar ? {width: '100%'} : {width: '12.5%'},
        image: commonStyles.roundedBorderLarge,
        appName: commonStyles.bold,
        version: {color: theme.colors.onSurfaceVariant},
        steps: {gap: styleDefaults.marginSize / 2},
        stepsTitle: {...commonStyles.bold, color: theme.colors.primary},
      }),
    [commonStyles, insets, isSidebar, styleDefaults.marginSize, theme.colors, width],
  );

  const body = (
    <>
      <View style={styles.identity}>
        <View style={styles.artwork}>
          <AppImage
            mode={'scaledimage'}
            image={fromAsset(tricordarr, 'tricordarr.jpg')}
            style={styles.image}
            disableTouch={true}
          />
        </View>
        <View>
          <Text variant={'headlineSmall'} style={styles.appName}>
            Tricordarr
          </Text>
          <Pressable onPress={onVersionPress} disabled={!onWelcome}>
            <Text variant={'bodyMedium'} style={styles.version}>
              Version {DeviceInfo.getVersion()} (Build {DeviceInfo.getBuildNumber()})
              {__DEV__ ? '\nDevelopment Mode' : undefined}
            </Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.steps}>
        {isSidebar && (
          <Text variant={'labelLarge'} style={styles.stepsTitle}>
            Setup
          </Text>
        )}
        <OobeStepsView progress={progress} direction={isSidebar ? 'column' : 'row'} />
      </View>
    </>
  );

  if (isSidebar) {
    return (
      <View style={styles.frame}>
        <ScrollView scrollsToTop={false} contentContainerStyle={styles.frameContent}>
          {body}
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={styles.frame}>
      <View style={styles.frameContent}>{body}</View>
    </View>
  );
};

interface OobeFrameViewProps {
  /** The setup stack's navigation state, which says which step is on screen. */
  state: {routes: readonly OobeRoute[]; index: number};
}

/**
 * The layout of the setup stack (its navigator's `layout`). A phone gets the screens alone. A tablet puts the artwork
 * and the steps of the flow in a sidebar beside the screens, or in a band above them when there is no room for two
 * panes. The current step comes from the stack's own state, so a screen does not say which step it is.
 *
 * The screens are always the second child of the same views, so moving between frames (rotating, resizing) never
 * remounts the stack. The screens get the safe-area insets less the edge the frame already clears, so their headers
 * do not pad for a status bar the band sits under.
 */
export const OobeFrameView = ({state, children}: PropsWithChildren<OobeFrameViewProps>) => {
  const {isTabletLayout, isTabletDevice} = useFormFactor();
  const availableWidth = useAvailableWidth();
  const insets = useSafeAreaInsets();
  const frame = getOobeFrame({isTabletLayout, isTabletDevice, availableWidth});
  const progress = useMemo(() => getOobeProgress(state.routes, state.index), [state.routes, state.index]);

  const contentInsets = useMemo(() => {
    if (frame === 'sidebar') {
      return {...insets, left: 0};
    }
    if (frame === 'band') {
      return {...insets, top: 0};
    }
    return insets;
  }, [frame, insets]);

  return (
    <View style={frame === 'sidebar' ? fixedStyles.row : fixedStyles.column}>
      {frame !== 'none' && (
        <OobeFrameHeader layout={frame} progress={progress} width={getPaneWidth('side', availableWidth)} />
      )}
      <View style={fixedStyles.content}>
        <SafeAreaInsetsContext.Provider value={contentInsets}>
          <OobeFrameContext.Provider value={frame}>{children}</OobeFrameContext.Provider>
        </SafeAreaInsetsContext.Provider>
      </View>
    </View>
  );
};
