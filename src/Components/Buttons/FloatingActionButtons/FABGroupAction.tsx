import type {GestureResponderEvent} from 'react-native';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {FabGroupActionType} from '#src/Types';

interface Props {
  icon: IconSource;
  label?: string;
  onPress: (e: GestureResponderEvent) => void;
  color?: string;
  backgroundColor?: string;
  testID: string;
  /** Grays the action out and ignores taps on it. Paper's group has no disabled state of its own. */
  disabled?: boolean;
}

/** Builds one action of a BaseFABGroup. It uses hooks, so call it on every render and leave out the result instead. */
export const FabGroupAction = ({
  icon,
  label,
  onPress,
  backgroundColor,
  color,
  testID,
  disabled = false,
}: Props): FabGroupActionType => {
  const {theme} = useAppTheme();
  const {asPrivilegedUser} = useElevation();

  const actionColor = asPrivilegedUser ? theme.colors.constantWhite : color ? color : theme.colors.inverseOnSurface;
  const actionBackgroundColor = asPrivilegedUser
    ? theme.colors.twitarrNegativeButton
    : backgroundColor
      ? backgroundColor
      : theme.colors.inverseSurface;

  if (disabled) {
    return {
      icon,
      label,
      color: theme.colors.onSurfaceDisabled,
      labelTextColor: theme.colors.onSurfaceDisabled,
      accessibilityLabel: label && `${label}, unavailable`,
      style: {backgroundColor: theme.colors.surfaceDisabled},
      onPress: () => {},
      testID,
    };
  }

  return {
    icon: icon,
    label: label,
    color: actionColor,
    style: {
      backgroundColor: actionBackgroundColor,
    },
    onPress: onPress,
    testID: testID,
  };
};
