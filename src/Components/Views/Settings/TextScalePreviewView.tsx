import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {createTextScale} from '#src/Libraries/TextScale';
import {twitarrTheme} from '#src/Styles/Theme';

interface TextScalePreviewViewProps {
  /** The text scale being previewed (a stop), or null for Default. */
  scale: number | null;
}

/**
 * Sample title, body and label text at a text size that has not been applied yet, so the Text Size slider can show the
 * result while it is dragged. The rest of the app changes when the slider is released.
 */
export const TextScalePreviewView = ({scale}: TextScalePreviewViewProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {deviceScale} = useTextScale();
  const preview = useMemo(() => createTextScale({appScale: scale, deviceScale}), [deviceScale, scale]);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        box: {
          ...commonStyles.paddingSmall,
          ...commonStyles.roundedBorderLarge,
          ...commonStyles.surfaceVariant,
          ...commonStyles.gapSmall,
        },
        title: {
          fontSize: preview.toToken(twitarrTheme.fonts.titleLarge.fontSize),
          lineHeight: preview.toToken(twitarrTheme.fonts.titleLarge.lineHeight),
          color: theme.colors.onSurfaceVariant,
        },
        body: {
          fontSize: preview.toToken(twitarrTheme.fonts.bodyLarge.fontSize),
          lineHeight: preview.toToken(twitarrTheme.fonts.bodyLarge.lineHeight),
          color: theme.colors.onSurfaceVariant,
        },
        label: {
          fontSize: preview.toToken(twitarrTheme.fonts.labelMedium.fontSize),
          lineHeight: preview.toToken(twitarrTheme.fonts.labelMedium.lineHeight),
          color: theme.colors.onSurfaceVariant,
        },
      }),
    [commonStyles, preview, theme.colors.onSurfaceVariant],
  );

  return (
    <View style={styles.box} testID={'textScale-preview'}>
      <Text style={styles.title}>Sample title</Text>
      <Text style={styles.body}>This is how body text will look throughout the app.</Text>
      <Text style={styles.label}>Label text</Text>
    </View>
  );
};
