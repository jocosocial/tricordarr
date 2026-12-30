import {HeaderTitle, type HeaderTitleProps} from '@react-navigation/elements';
import {Header, type StackHeaderProps, type StackNavigationOptions} from '@react-navigation/stack';
import React, {useState} from 'react';
import {StyleSheet, View, type ViewStyle} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {MeasuredWidthView} from '#src/Components/Views/MeasuredWidthView';
import {getHeaderSpace} from '#src/Libraries/Layout/HeaderLayout';
import {isIOS} from '#src/Libraries/Platform/Detection';

/** React Navigation adds margins to a header's content on iOS stacks at least this wide, such as not a narrow pane. */
const IOS_WIDE_HEADER_MIN_WIDTH = 414;
const IOS_WIDE_HEADER_MARGINS = 10;

/** A header button container's padding on the screen edge side. */
const getPadding = (
  style: StackNavigationOptions['headerLeftContainerStyle'],
  side: 'paddingLeft' | 'paddingRight',
) => {
  const padding = (StyleSheet.flatten(style) as ViewStyle | undefined)?.[side];
  return typeof padding === 'number' ? padding : 0;
};

/**
 * The basis of both button containers, which they shrink from equally, in place of React Navigation's zero. With a zero
 * basis a minimum width also takes space from a header that had room. It is a constant set from the first render, because
 * a basis that changes later is ignored: React Native keeps the one it first worked out.
 */
const CONTAINER_FLEX_BASIS = 10000;

/** A header button container's style, held at least as wide as its buttons once they are measured. */
const getContainerStyle = (
  style: StackNavigationOptions['headerLeftContainerStyle'],
  minWidth: number | undefined,
) => ({
  ...(StyleSheet.flatten(style) as ViewStyle | undefined),
  flexBasis: CONTAINER_FLEX_BASIS,
  flexShrink: 1,
  minWidth,
});

/**
 * The screen's title, or the default one, held to a width. The default title takes the width itself, because wrapping it
 * would shift it by a pixel on Android.
 */
const getTitleRenderer = (headerTitle: StackNavigationOptions['headerTitle'], maxWidth: number | undefined) => {
  return (titleProps: HeaderTitleProps) => {
    const widthStyle = maxWidth === undefined ? undefined : {maxWidth};
    if (typeof headerTitle === 'function') {
      return <View style={widthStyle}>{headerTitle(titleProps)}</View>;
    }
    return <HeaderTitle {...titleProps} style={StyleSheet.flatten([titleProps.style, widthStyle])} />;
  };
};

/**
 * The header of every stack screen: React Navigation's, except that the title is never under the right buttons.
 *
 * React Navigation gives the two button containers equal widths however wide their content is, so many buttons spill over
 * a centered title. This measures both sets of buttons and holds each container at least that wide. A title that already
 * fits stays where it was, one that doesn't moves over, and one with no room is cut off.
 */
export const AppStackHeader = (props: StackHeaderProps) => {
  const {options, layout} = props;
  const insets = useSafeAreaInsets();
  const [leftWidth, setLeftWidth] = useState(0);
  const [rightWidth, setRightWidth] = useState(0);

  const {headerLeft, headerRight, headerTitle} = options;
  const titleAlign = options.headerTitleAlign ?? (isIOS ? 'center' : 'left');
  const space = getHeaderSpace({
    headerWidth: layout.width,
    outerSpacing:
      insets.left + insets.right + (isIOS && layout.width >= IOS_WIDE_HEADER_MIN_WIDTH ? IOS_WIDE_HEADER_MARGINS : 0),
    titleAlign,
    leftWidth,
    leftPadding: getPadding(options.headerLeftContainerStyle, 'paddingLeft'),
    rightWidth,
    rightPadding: getPadding(options.headerRightContainerStyle, 'paddingRight'),
  });

  const measuredOptions: StackNavigationOptions = {
    ...options,
    // Returning nothing when there is no button matters: React Navigation spaces the title by whether there is one.
    headerLeft:
      headerLeft &&
      (buttonProps => {
        const button = headerLeft(buttonProps);
        return button ? <MeasuredWidthView onWidth={setLeftWidth}>{button}</MeasuredWidthView> : null;
      }),
    headerRight:
      headerRight &&
      (buttonProps => {
        const buttons = headerRight(buttonProps);
        return buttons ? <MeasuredWidthView onWidth={setRightWidth}>{buttons}</MeasuredWidthView> : null;
      }),
    // A title string moves to `title`, because this replaces `headerTitle`.
    title: typeof headerTitle === 'string' ? headerTitle : options.title,
    headerTitle: getTitleRenderer(headerTitle, space?.titleMaxWidth),
    headerRightContainerStyle: getContainerStyle(options.headerRightContainerStyle, space?.rightMinWidth),
    // A left-aligned title's left container is only as wide as its content already.
    ...(titleAlign === 'center' && {
      headerLeftContainerStyle: getContainerStyle(options.headerLeftContainerStyle, space?.leftMinWidth),
    }),
  };

  return <Header {...props} options={measuredOptions} />;
};
