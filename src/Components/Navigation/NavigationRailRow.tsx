import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, type TextStyle, View} from 'react-native';
import {Text, TouchableRipple} from 'react-native-paper';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {
  RAIL_EXPANDED_ROW_WIDTH,
  RAIL_ICON_SLOT_WIDTH,
  RAIL_ROW_HEIGHT,
  RAIL_ROW_INSET,
  withAlpha,
} from '#src/Libraries/Layout/NavRail';

interface NavigationRailRowProps {
  /** Draws the icon (or avatar) in the color the row wants it, which depends on whether the row is active. */
  renderIcon: (color: string) => ReactNode;
  label: string;
  active?: boolean;
  /** Whether the rail is docked open. Shows the label, and moves the badge from the icon's corner to the row's end. */
  expanded: boolean;
  /** Unread count. Zero or undefined shows no badge. */
  badge?: number | string;
  /** Style merged over the badge's own, for a badge that is not the default color (a warning count, say). */
  badgeStyle?: TextStyle;
  /** An empty alert dot on the icon's corner, for a row that has something new but no count to show. */
  dot?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  testID: string;
}

// The label has a fixed width (the expanded row's, less the icon slot and the right gap) so it never re-wraps while the
// rail animates; the row clips it away when the rail is collapsed.
const LABEL_WIDTH = RAIL_EXPANDED_ROW_WIDTH - RAIL_ICON_SLOT_WIDTH - RAIL_ROW_INSET * 2;
const DOT_SIZE = 10;

/**
 * One row of the navigation rail: a 24pt icon in a 48pt slot, then the label. Collapsed, the rail is only as wide as the
 * slot and clips the label, so the row reads as the bare icon (Home Assistant's sidebar). The active row is the primary
 * color on a rounded rectangle tinted with it. Used for destinations and for the footer's persistent icons, such as
 * Settings. A `badgeStyle` recolors the badge wherever it sits. Paper's Badge sets `alignSelf: 'flex-end'`, so the trailing badge overrides it to center on the row.
 */
export const NavigationRailRow = ({
  renderIcon,
  label,
  active = false,
  expanded,
  badge,
  badgeStyle,
  dot = false,
  onPress,
  onLongPress,
  testID,
}: NavigationRailRowProps) => {
  const {theme} = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          height: RAIL_ROW_HEIGHT,
          marginHorizontal: RAIL_ROW_INSET,
          marginBottom: RAIL_ROW_INSET,
          borderRadius: 8,
          overflow: 'hidden',
          backgroundColor: active ? withAlpha(theme.colors.primary, 0.12) : 'transparent',
        },
        content: {
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
        },
        iconSlot: {
          width: RAIL_ICON_SLOT_WIDTH,
          height: RAIL_ROW_HEIGHT,
          alignItems: 'center',
          justifyContent: 'center',
        },
        label: {
          width: LABEL_WIDTH,
          color: active ? theme.colors.primary : theme.colors.onSurface,
        },
        cornerBadge: {
          position: 'absolute',
          top: 3,
          right: 6,
          ...badgeStyle,
        },
        trailingBadge: {
          position: 'absolute',
          alignSelf: 'center',
          right: RAIL_ROW_INSET * 2,
          ...badgeStyle,
        },
        dot: {
          position: 'absolute',
          top: 8,
          right: 12,
          width: DOT_SIZE,
          height: DOT_SIZE,
          borderRadius: DOT_SIZE / 2,
          backgroundColor: theme.colors.error,
          borderWidth: 1.5,
          borderColor: theme.colors.elevation.level2,
        },
      }),
    [
      active,
      badgeStyle,
      theme.colors.elevation.level2,
      theme.colors.error,
      theme.colors.onSurface,
      theme.colors.primary,
    ],
  );
  const iconColor = active ? theme.colors.primary : withAlpha(theme.colors.onSurface, 0.6);

  return (
    <TouchableRipple
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.row}
      testID={testID}
      accessibilityRole={'button'}
      accessibilityLabel={label}
      accessibilityState={{selected: active}}>
      <View style={styles.content}>
        <View style={styles.iconSlot}>
          {renderIcon(iconColor)}
          {!expanded && !!badge && (
            <AppBadge size={16} style={styles.cornerBadge} testID={`${testID}-badge`}>
              {badge}
            </AppBadge>
          )}
          {dot && <View style={styles.dot} testID={`${testID}-dot`} />}
        </View>
        <Text variant={'bodyMedium'} style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {expanded && !!badge && (
          <AppBadge size={20} style={styles.trailingBadge} testID={`${testID}-badge`}>
            {badge}
          </AppBadge>
        )}
      </View>
    </TouchableRipple>
  );
};
