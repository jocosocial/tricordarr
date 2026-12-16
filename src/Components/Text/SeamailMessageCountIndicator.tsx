import pluralize from 'pluralize';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';

/** From this text scale up the message count is abbreviated. */
const COMPACT_TEXT_SCALE = 1.5;

export const SeamailMessageCountIndicator = ({
  totalPostCount,
  badgeCount,
}: {
  totalPostCount: number;
  badgeCount: number;
}) => {
  const {commonStyles} = useStyles();
  // At large text sizes the right column would squeeze the title, so the count is abbreviated.
  const compact = useTextScale().scale >= COMPACT_TEXT_SCALE;
  const styles = StyleSheet.create({
    container: {
      ...commonStyles.verticalContainer,
    },
    textContainer: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    text: {
      ...(badgeCount ? commonStyles.bold : undefined),
    },
    badge: {
      ...commonStyles.marginLeftSmall,
      ...commonStyles.paddingHorizontalSmall,
      ...commonStyles.bold,
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <Text variant={'bodyMedium'} style={styles.text}>
          {compact ? `${totalPostCount} msg` : `${totalPostCount} ${pluralize('messages', totalPostCount)}`}
        </Text>
        {!!badgeCount && <AppBadge style={styles.badge}>{`${badgeCount} new`}</AppBadge>}
      </View>
    </View>
  );
};
