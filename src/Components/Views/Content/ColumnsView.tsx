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
}

/**
 * Columns side by side, in a preset's proportions, starting level. The widths are flexible and never computed, so they
 * follow the space while it changes. The caller decides whether there is room for columns, with `usePageSpace`.
 */
export const ColumnsView = ({preset, columns, gap = 0, lastColumnMaxWidth}: ColumnsViewProps) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () => StyleSheet.create({row: {...commonStyles.flexRow, ...commonStyles.alignItemsStart, gap}}),
    [commonStyles, gap],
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
