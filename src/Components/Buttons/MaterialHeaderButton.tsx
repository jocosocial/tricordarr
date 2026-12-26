import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons';
import React, {useMemo} from 'react';
import {StyleSheet, Text, View, type ViewStyle} from 'react-native';
import {
  defaultRenderVisibleButton,
  HeaderButton,
  type HeaderButtonsComponentType,
} from 'react-navigation-header-buttons';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppConstants} from '#src/Libraries/AppConstants';
import {capTextScale} from '#src/Libraries/TextScale';

/** Size of a header button's icon. The button's touch target is larger (`AppConstants.minTouchTarget`). */
export const HEADER_ICON_SIZE = 23;

/**
 * How far a header button's touch target extends past each side of its centered icon. Spacing meant to be measured from
 * the icon rather than the target (the drawer button's gap to the title) subtracts this.
 */
export const HEADER_TOUCH_INSET = (AppConstants.minTouchTarget - HEADER_ICON_SIZE) / 2;

/**
 * Button for navigation headers. Based on
 * https://github.com/vonovak/react-navigation-header-buttons/blob/master/example/src/components/MaterialHeaderButton.tsx
 *
 * The icon is centered in a pressable grown to the minimum touch target, so the target, the native ripple and the icon
 * all share one center.
 */
export const MaterialHeaderButton: HeaderButtonsComponentType = props => {
  const {theme} = useAppTheme();

  const {commonStyles} = useStyles();
  const chromeTextScale = capTextScale(useTextScale());
  // A disabled button gets the theme's disabled tone so it reads as inert.
  const disabledColor = props.disabled ? theme.colors.onSurfaceDisabled : undefined;
  const color = disabledColor ?? (props.color || theme.colors.onBackground);
  const {style: itemStyle} = props;
  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
        },
        // The icon is 23dp; the pressable is grown to the minimum touch target so the button is easy to hit. The
        // library's default container style centers the icon in it. A style given on the Item (e.g. the disabled
        // opacity on selection-mode buttons) is merged in rather than replaced.
        pressTarget: {
          minWidth: AppConstants.minTouchTarget,
          minHeight: AppConstants.minTouchTarget,
          // No iPad pointer hover effect, which the library turns on. iOS puts a view of its own beside the button
          // while the effect fades, and React Native's debug builds crash if the button is removed meanwhile, as Back is.
          cursor: 'auto',
          ...(StyleSheet.flatten(itemStyle) as ViewStyle | undefined),
        },
        // Follows the icon's color, so an Item given an explicit color keeps its label legible too.
        title: {color, fontSize: chromeTextScale.toToken(17), marginLeft: 4},
      }),
    [commonStyles, itemStyle, color, chromeTextScale],
  );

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
      color={color}
      // alternative way to customize what is rendered:
      renderButton={itemProps => {
        // access anything that was defined on <Item ... />
        const {color: itemColor, iconName, title} = itemProps;
        // showTitle is a custom prop, access it via type assertion
        const showTitle = (itemProps as any).showTitle;

        // On iOS, if both icon and title are provided and showTitle is enabled, render both (e.g., for back button)
        if (showTitle) {
          return (
            <View style={styles.button}>
              <MaterialCommunityIcons name={iconName as any} color={itemColor} size={HEADER_ICON_SIZE} />
              <Text style={styles.title}>{title}</Text>
            </View>
          );
        }

        return iconName ? (
          <MaterialCommunityIcons name={iconName as any} color={itemColor} size={HEADER_ICON_SIZE} />
        ) : (
          // will render text with default styles
          defaultRenderVisibleButton(itemProps)
        );
      }}
    />
  );
};
