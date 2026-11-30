import React, {PropsWithChildren, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';

/**
 * Lays out the fields of a form in a column with one consistent gap between them, and a small inset above
 * the first and below the last so the form does not touch whatever surrounds it (a list header, say).
 * Fields own no outer spacing themselves, so a form needs no per-field wrapper views or margin styles.
 */
export const FormView = ({children}: PropsWithChildren) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        form: {
          ...commonStyles.gapSmall,
          ...commonStyles.paddingVerticalSmall,
        },
      }),
    [commonStyles],
  );
  return <View style={styles.form}>{children}</View>;
};
