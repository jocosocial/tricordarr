import React, {Children, Fragment, isValidElement, type PropsWithChildren, type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {RowGroupContext} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface RowGroupProps extends PropsWithChildren {
  /** Heading drawn above the box. Leave it out for a group that needs none. */
  title?: string;
  testID?: string;
  /**
   * How many rows sit side by side, for short fields in a wide box. A last row with no neighbour takes the full width.
   * With 2, don't pass a row that can render nothing: it would leave a hole.
   */
  columns?: 1 | 2;
}

const DIVIDER_WIDTH = 1;

/**
 * Flattens fragments and arrays, and drops `null`, `undefined` and booleans, so conditionals and fragments count
 * as rows of their own. `Children.toArray` alone leaves a fragment as a single child.
 */
export const flattenRows = (children: ReactNode, keyPrefix = ''): ReactNode[] => {
  const rows: ReactNode[] = [];
  Children.toArray(children).forEach((child, index) => {
    const key = `${keyPrefix}${isValidElement(child) && child.key != null ? child.key : index}`;
    if (isValidElement<PropsWithChildren>(child) && child.type === Fragment) {
      rows.push(...flattenRows(child.props.children, `${key}/`));
    } else if (isValidElement(child)) {
      rows.push(React.cloneElement(child, {key}));
    } else if (child !== null && child !== undefined && typeof child !== 'boolean' && child !== '') {
      rows.push(<Fragment key={key}>{child}</Fragment>);
    }
  });
  return rows;
};

/** Splits `rows` into the lines of a group, each with at most `columns` rows. */
export const toGroupLines = <T,>(rows: T[], columns: number): T[][] => {
  const lines: T[][] = [];
  for (let i = 0; i < rows.length; i += columns) {
    lines.push(rows.slice(i, i + columns));
  }
  return lines;
};

/**
 * A heading above a rounded box with a 1-point outline that holds rows, with a divider between rows and none after
 * the last. The same on phones and tablets. Settings, Help and detail screens use it; ordinary lists keep `ListSection`.
 *
 * Every row is wrapped in a clipped view that carries the divider along its top edge. A row that renders nothing
 * collapses to zero height, which clips its divider away, so no row ever leaves a stray line. The first visible row's
 * divider is pushed under the box's own outline.
 */
export const RowGroup = ({title, testID, columns = 1, children}: RowGroupProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const lines = toGroupLines(flattenRows(children), columns);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        group: {
          ...commonStyles.marginHorizontalSmall,
          marginVertical: styleDefaults.marginSize / 2,
        },
        heading: {
          ...commonStyles.fontSizeDefault,
          ...commonStyles.bold,
          color: theme.colors.primary,
          paddingHorizontal: styleDefaults.marginSize / 2,
          paddingBottom: styleDefaults.marginSize / 4,
        },
        box: {
          ...commonStyles.roundedBorderCard,
          borderWidth: DIVIDER_WIDTH,
          borderColor: theme.colors.outlineVariant,
          backgroundColor: theme.colors.background,
          overflow: 'hidden',
        },
        // Shifts the first row's divider up under the outline; the box clips it.
        column: {marginTop: -DIVIDER_WIDTH},
        row: {overflow: 'hidden'},
        cells: {...commonStyles.flexRow},
        cell: {...commonStyles.flex},
        nextCell: {
          ...commonStyles.flex,
          borderLeftWidth: DIVIDER_WIDTH,
          borderLeftColor: theme.colors.outlineVariant,
        },
        divider: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: DIVIDER_WIDTH,
          backgroundColor: theme.colors.outlineVariant,
        },
      }),
    [
      commonStyles,
      styleDefaults.marginSize,
      theme.colors.background,
      theme.colors.outlineVariant,
      theme.colors.primary,
    ],
  );

  return (
    <View style={styles.group} testID={testID}>
      {title ? (
        <Text style={styles.heading} accessibilityRole={'header'}>
          {title}
        </Text>
      ) : null}
      <RowGroupContext.Provider value={true}>
        <View style={styles.box}>
          <View style={styles.column}>
            {lines.map(line => (
              <View key={(line[0] as React.ReactElement).key} style={styles.row}>
                <View pointerEvents={'none'} style={styles.divider} />
                {line.length === 1 ? (
                  line[0]
                ) : (
                  <View style={styles.cells}>
                    {line.map((row, index) => (
                      <View key={(row as React.ReactElement).key} style={index === 0 ? styles.cell : styles.nextCell}>
                        {row}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>
      </RowGroupContext.Provider>
    </View>
  );
};

/**
 * Padding for a row that draws its own layout inside a `RowGroup` (switches, pickers, sliders), so it lines up
 * with the rows built on list items.
 */
export const useGroupRowStyle = () => {
  const {styleDefaults} = useStyles();
  return useMemo(
    () => ({
      paddingHorizontal: styleDefaults.marginSize * 0.8,
      paddingVertical: styleDefaults.marginSize / 2,
    }),
    [styleDefaults.marginSize],
  );
};

/** A row of a `RowGroup` that holds plain content, such as a paragraph, padded like the other rows. */
export const GroupContentRow = ({children}: PropsWithChildren) => {
  const style = useGroupRowStyle();
  return <View style={style}>{children}</View>;
};
