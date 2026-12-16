import {useMemo} from 'react';
import {StyleSheet, type TextStyle} from 'react-native';
import {type HelperTextProps, HelperText as PaperHelperText} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';

/**
 * Paper's HelperText at the app's text size. Paper hardcodes the size at 12 and ignores the theme's fonts, so this
 * applies `commonStyles.fontSizeHelper`. A `fontSize` in the caller's style wins.
 */
export const HelperText = ({style, ...props}: HelperTextProps) => {
  const {commonStyles} = useStyles();
  const merged = useMemo(
    () =>
      StyleSheet.create({
        text: {...commonStyles.fontSizeHelper, ...(StyleSheet.flatten(style) as TextStyle | undefined)},
      }).text,
    [commonStyles.fontSizeHelper, style],
  );
  return <PaperHelperText {...props} style={merged} />;
};
