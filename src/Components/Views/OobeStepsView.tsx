import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {getOobeStepState, type OobeProgress, type OobeStepState} from '#src/Libraries/Onboarding/OobeSteps';

interface OobeStepsViewProps {
  progress: OobeProgress;
  /** `column` lists the steps down a sidebar, `row` spreads them across a band. */
  direction: 'column' | 'row';
}

interface OobeStepMarkerProps {
  state: OobeStepState;
  number: number;
}

/** The circle beside a step: a check once it is done, else its number, outlined in the primary color while current. */
const OobeStepMarker = ({state, number}: OobeStepMarkerProps) => {
  const {styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const styles = useMemo(() => {
    const size = styleDefaults.iconSize + styleDefaults.iconSizeSmall / 4;
    return StyleSheet.create({
      marker: {
        minWidth: size,
        minHeight: size,
        borderRadius: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: state === 'current' ? 2 : state === 'upcoming' ? StyleSheet.hairlineWidth * 2 : 0,
        borderColor: state === 'current' ? theme.colors.primary : theme.colors.outline,
        backgroundColor: state === 'done' ? theme.colors.primary : undefined,
      },
      number: {
        color: state === 'current' ? theme.colors.primary : theme.colors.onSurfaceVariant,
        fontWeight: state === 'current' ? 'bold' : undefined,
      },
    });
  }, [state, styleDefaults.iconSize, styleDefaults.iconSizeSmall, theme.colors]);

  return (
    <View style={styles.marker}>
      {state === 'done' ? (
        <AppIcon icon={AppIcons.check} small={true} color={theme.colors.onPrimary} />
      ) : (
        <Text variant={'labelLarge'} style={styles.number}>
          {number}
        </Text>
      )}
    </View>
  );
};

/**
 * The steps of the setup flow running, with the done ones checked and the current one highlighted. It is an indicator,
 * not navigation: a step can't be tapped, because the steps before a commit can't be returned to once it has happened.
 *
 * Screen readers and UI tests get it as one element that names the current step, so the step titles do not read as
 * the screen's own text (an end-to-end flow waits for "Permissions" to show, say).
 */
export const OobeStepsView = ({progress, direction}: OobeStepsViewProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const {steps, currentIndex} = progress;
  const isRow = direction === 'row';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        list: {
          flexDirection: isRow ? 'row' : 'column',
          gap: isRow ? 0 : styleDefaults.marginSize / 4,
        },
        step: isRow
          ? {flex: 1, minWidth: 0, alignItems: 'center', gap: styleDefaults.marginSize / 4}
          : {
              ...commonStyles.flexRow,
              ...commonStyles.alignItemsCenter,
              minHeight: styleDefaults.marginSize * 2,
              gap: styleDefaults.marginSize / 2,
            },
        title: {color: theme.colors.onSurfaceVariant, textAlign: isRow ? 'center' : 'left'},
        currentTitle: {color: theme.colors.onSurface, fontWeight: 'bold', textAlign: isRow ? 'center' : 'left'},
      }),
    [commonStyles, isRow, styleDefaults.marginSize, theme.colors],
  );

  const current = steps[currentIndex];
  const label = current ? `Setup, step ${currentIndex + 1} of ${steps.length}: ${current.title}` : 'Setup';

  return (
    <View style={styles.list} accessible={true} accessibilityRole={'text'} accessibilityLabel={label}>
      {steps.map((step, index) => {
        const state = getOobeStepState(index, currentIndex);
        return (
          <View key={step.key} style={styles.step}>
            <OobeStepMarker state={state} number={index + 1} />
            <Text
              variant={isRow ? 'labelMedium' : 'bodyLarge'}
              style={state === 'current' ? styles.currentTitle : styles.title}
              numberOfLines={isRow ? 2 : undefined}>
              {step.title}
            </Text>
          </View>
        );
      })}
    </View>
  );
};
