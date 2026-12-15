import React, {type PropsWithChildren, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';

/**
 * The single owner of spacing for a list of `DailyThemeCard`s: a column with one gap between cards and the same inset
 * on all four sides, so the first card clears whatever header sits above it. Cards are its direct children and own no
 * outer spacing. Used wherever themes are listed, such as the Daily Themes screen and the schedule preview.
 */
export const DailyThemeCardList = ({children}: PropsWithChildren) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        list: {
          ...commonStyles.gapSmall,
          ...commonStyles.paddingSmall,
        },
      }),
    [commonStyles],
  );

  return <View style={styles.list}>{children}</View>;
};
