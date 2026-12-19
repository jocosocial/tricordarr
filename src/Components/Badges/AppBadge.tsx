import React, {useMemo} from 'react';
import {StyleSheet, type TextStyle} from 'react-native';
import {Badge, type BadgeProps} from 'react-native-paper';

import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {capTextScale} from '#src/Libraries/TextScale';

/** Paper's default badge size. Its text is half of the size. */
const DEFAULT_BADGE_SIZE = 20;

/**
 * Paper's Badge with its text and pill sized for the app's text size, capped for chrome. Paper sizes badge text as
 * half the badge size and ignores the theme's fonts. Use this instead of `Badge` directly.
 */
export const AppBadge = ({size = DEFAULT_BADGE_SIZE, style, ...props}: BadgeProps) => {
  const chromeTextScale = capTextScale(useTextScale());
  const merged = useMemo(
    () =>
      StyleSheet.create({
        badge: {
          fontSize: chromeTextScale.toToken(size * 0.5),
          ...(StyleSheet.flatten(style) as TextStyle | undefined),
        },
      }).badge,
    [chromeTextScale, size, style],
  );
  return <Badge {...props} size={size * chromeTextScale.scale} style={merged} />;
};
