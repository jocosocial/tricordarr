import React, {type PropsWithChildren, type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {type ColumnsPreset, getColumnWeight} from '#src/Libraries/Layout/LayoutPresets';

interface ColumnProps {
  weight: number;
  gap: number;
  maxWidth?: number;
}

/** One column, as wide as its weight beside the others. */
const Column = ({weight, gap, maxWidth, children}: PropsWithChildren<ColumnProps>) => {
  const styles = useMemo(
    () => StyleSheet.create({column: {flex: weight, minWidth: 0, gap, maxWidth}}),
    [gap, maxWidth, weight],
  );
  return <View style={styles.column}>{children}</View>;
};

interface ColumnsViewProps {
  preset: ColumnsPreset;
  /** The content of each column, left to right. */
  columns: ReactNode[];
  /** Space between the columns, and between the pieces of each column. */
  gap?: number;
  /** The most the last column takes. The others share what it leaves. */
  lastColumnMaxWidth?: number;
  /**
   * Take the height the row is given and make every column that tall, for columns that scroll on their own. A column's
   * content then needs `flex: 1` to fill it. Without it the row is as tall as its content and columns start level.
   */
  fill?: boolean;
}

/**
 * Columns side by side, in a preset's proportions, starting level. The widths are flexible and never computed, so they
 * follow the space while it changes. The caller decides whether there is room for columns, with `usePageSpace`.
 */
export const ColumnsView = ({preset, columns, gap = 0, lastColumnMaxWidth, fill = false}: ColumnsViewProps) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          ...commonStyles.flexRow,
          ...(fill ? {...commonStyles.flex, alignItems: 'stretch'} : commonStyles.alignItemsStart),
          gap,
        },
      }),
    [commonStyles, fill, gap],
  );

  return (
    <View style={styles.row}>
      {columns.map((column, index) => (
        <Column
          key={index}
          weight={getColumnWeight(preset, index)}
          gap={gap}
          maxWidth={index === columns.length - 1 ? lastColumnMaxWidth : undefined}>
          {column}
        </Column>
      ))}
    </View>
  );
};
