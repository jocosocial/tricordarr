import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons';
import React, {createContext, useContext} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {
  defaultRenderVisibleButton,
  HeaderButton,
  type HeaderButtonsComponentType,
} from 'react-navigation-header-buttons';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppConstants} from '#src/Libraries/AppConstants';

/** Size of a header button's icon. The button's touch target is larger (`AppConstants.minTouchTarget`). */
export const HEADER_ICON_SIZE = 23;

/**
 * Where a header button's icon sits inside its minimum-size touch target. A group at the screen edge anchors its
 * icons to that edge, so growing the touch target does not move the icon; the extra area extends toward the middle of
 * the header instead of past the edge, where the container would cut it off.
 */
export const HeaderButtonAlignContext = createContext<'flex-start' | 'flex-end'>('flex-end');

/**
 * Button for navigation headers. Based on
 * https://github.com/vonovak/react-navigation-header-buttons/blob/master/example/src/components/MaterialHeaderButton.tsx
 */
export const MaterialHeaderButton: HeaderButtonsComponentType = props => {
  const {theme} = useAppTheme();

  const {commonStyles} = useStyles();
  const iconAlign = useContext(HeaderButtonAlignContext);
  // A disabled button gets the theme's disabled tone so it reads as inert.
  const disabledColor = props.disabled ? theme.colors.onSurfaceDisabled : undefined;
  const styles = StyleSheet.create({
    button: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    // The icon is 23dp; the pressable is grown to the minimum touch target so the button is easy to hit.
    pressTarget: {
      minWidth: AppConstants.minTouchTarget,
      minHeight: AppConstants.minTouchTarget,
      alignItems: iconAlign,
    },
    // Follows the icon's color, so an Item given an explicit color keeps its label legible too.
    title: {color: disabledColor ?? (props.color || theme.colors.onBackground), fontSize: 17, marginLeft: 4},
  });

  // the `props` here come from <Item ... />
  // you may access them and pass something else to `HeaderButton` if you like
  return (
    <HeaderButton
      // the usual way to render:
      // IconComponent={MaterialCommunityIcons}
      // iconSize={23}
      // you can customize the colors, by default colors from React navigation theme will be used
      // pressColor="blue"
      {...props}
      style={styles.pressTarget}
      color={disabledColor ?? (props.color || theme.colors.onBackground)}
      // alternative way to customize what is rendered:
      renderButton={itemProps => {
        // access anything that was defined on <Item ... />
        const {color, iconName, title} = itemProps;
        // showTitle is a custom prop, access it via type assertion
        const showTitle = (itemProps as any).showTitle;

        // On iOS, if both icon and title are provided and showTitle is enabled, render both (e.g., for back button)
        if (showTitle) {
          return (
            <View style={styles.button}>
              <MaterialCommunityIcons name={iconName as any} color={color} size={HEADER_ICON_SIZE} />
              <Text style={styles.title}>{title}</Text>
            </View>
          );
        }

        return iconName ? (
          <MaterialCommunityIcons name={iconName as any} color={color} size={HEADER_ICON_SIZE} />
        ) : (
          // will render text with default styles
          defaultRenderVisibleButton(itemProps)
        );
      }}
    />
  );
};
